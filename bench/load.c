// Closed-loop HTTP/1.1 load generator: load <port> <keep|close> <connections> <seconds> <max requests> <path> <max id> [reads per write]
// With <reads per write> as a last argument, every <reads per write> + 1st request of a connection is a PUT of a new title.
// "{id}" in <path> becomes a random id from 1 to <max id>.
// Every response must be 200 with a complete body; anything else counts as an error.
#include <arpa/inet.h>
#include <netinet/tcp.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/socket.h>
#include <time.h>
#include <unistd.h>

static int port, keep_alive, max_id, reads_per_write;
static long max_requests;
static char *path_head, *path_tail;  // around "{id}"; path_tail is NULL without it
static uint64_t deadline;

typedef struct { int seed; long ok, errors, writes; size_t cap; uint32_t *ns; } Client;

static uint64_t now_ns(void) { return clock_gettime_nsec_np(CLOCK_UPTIME_RAW); }

static int dial(void) {
    int fd = socket(AF_INET, SOCK_STREAM, 0), on = 1;
    struct timeval limit = {.tv_sec = 5};
    struct sockaddr_in addr = {.sin_family = AF_INET, .sin_port = htons(port), .sin_addr.s_addr = htonl(INADDR_LOOPBACK)};
    setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &on, sizeof on);
    setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &limit, sizeof limit);
    setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &on, sizeof on);
    if (connect(fd, (struct sockaddr *)&addr, sizeof addr) == 0) return fd;
    close(fd);
    return -1;
}

// Returns 1 for a complete 200 response, 0 otherwise; *closing is set when the server ends the connection.
static int read_response(int fd, int *closing) {
    char buf[65536];
    size_t len = 0;
    char *body = NULL;
    while (!body) {
        ssize_t n = read(fd, buf + len, sizeof buf - 1 - len);
        if (n <= 0) return 0;
        len += n;
        buf[len] = 0;
        body = strstr(buf, "\r\n\r\n");
    }
    *body = 0;
    char *length = strcasestr(buf, "\r\ncontent-length:");
    if (!length) return 0;
    *closing = strcasestr(buf, "\r\nconnection: close") != NULL;
    int is_ok = strncmp(buf + 8, " 200", 4) == 0;  // the body reads below reuse buf
    size_t want = (body + 4 - buf) + strtoul(length + 17, NULL, 10);
    while (len < want) {
        ssize_t n = read(fd, buf, sizeof buf < want - len ? sizeof buf : want - len);
        if (n <= 0) return 0;
        len += n;
    }
    return len == want && is_ok;
}

static void *run_client(void *arg) {
    Client *c = arg;
    uint32_t rng = 2463534242u + c->seed * 7919u;
    int fd = -1;
    for (long i = 0; i < max_requests && now_ns() < deadline; i++) {
        rng ^= rng << 13; rng ^= rng >> 17; rng ^= rng << 5;
        char req[512], path[256];
        if (path_tail) snprintf(path, sizeof path, "%s%u%s", path_head, rng % max_id + 1, path_tail);
        else snprintf(path, sizeof path, "%s", path_head);
        const char *closes = keep_alive ? "" : "Connection: close\r\n";
        // Connections start at different points of the cycle, so that their writes do not arrive together.
        int writes = reads_per_write && (i + c->seed * 3) % (reads_per_write + 1) == reads_per_write;
        int size;
        if (writes) {
            char body[64];
            int length = snprintf(body, sizeof body, "{\"title\": \"Load %d %ld\"}", c->seed, i);
            size = snprintf(req, sizeof req, "PUT /api/bookmarks/%u HTTP/1.1\r\nHost: 127.0.0.1:%d\r\n%sContent-Type: application/json\r\n"
                            "Content-Length: %d\r\n\r\n%s", rng % max_id + 1, port, closes, length, body);
        } else {
            size = snprintf(req, sizeof req, "GET %s HTTP/1.1\r\nHost: 127.0.0.1:%d\r\n%s\r\n", path, port, closes);
        }
        uint64_t start = now_ns();
        int closing = 0;
        if (fd < 0) fd = dial();
        int ok = fd >= 0 && write(fd, req, size) == size && read_response(fd, &closing);
        uint64_t took = now_ns() - start;
        if (fd >= 0 && (!ok || closing || !keep_alive)) { close(fd); fd = -1; }
        if (!ok) { c->errors++; continue; }
        c->writes += writes;
        if ((size_t)c->ok == c->cap) c->ns = realloc(c->ns, (c->cap = c->cap ? c->cap * 2 : 65536) * sizeof *c->ns);
        c->ns[c->ok++] = took > UINT32_MAX ? UINT32_MAX : took;
    }
    if (fd >= 0) close(fd);
    return NULL;
}

static int by_value(const void *a, const void *b) {
    uint32_t x = *(const uint32_t *)a, y = *(const uint32_t *)b;
    return (x > y) - (x < y);
}

int main(int argc, char **argv) {
    if (argc != 8 && argc != 9) {
        fprintf(stderr, "usage: load <port> <keep|close> <connections> <seconds> <max requests> <path> <max id> [reads per write]\n");
        return 2;
    }
    port = atoi(argv[1]);
    keep_alive = strcmp(argv[2], "keep") == 0;
    int count = atoi(argv[3]);
    max_requests = atol(argv[5]) / count;
    path_head = argv[6];
    path_tail = strstr(path_head, "{id}");
    if (path_tail) { *path_tail = 0; path_tail += 4; }
    max_id = atoi(argv[7]);
    reads_per_write = argc == 9 ? atoi(argv[8]) : 0;
    Client *clients = calloc(count, sizeof *clients);
    pthread_t *threads = calloc(count, sizeof *threads);
    uint64_t start = now_ns();
    deadline = start + (uint64_t)(atof(argv[4]) * 1e9);
    for (int i = 0; i < count; i++) { clients[i].seed = i; pthread_create(&threads[i], NULL, run_client, &clients[i]); }
    long ok = 0, errors = 0, writes = 0;
    for (int i = 0; i < count; i++) { pthread_join(threads[i], NULL); ok += clients[i].ok; errors += clients[i].errors; writes += clients[i].writes; }
    double seconds = (now_ns() - start) / 1e9;
    uint32_t *all = malloc((ok + 1) * sizeof *all);
    size_t at = 0;
    for (int i = 0; i < count; i++) { memcpy(all + at, clients[i].ns, clients[i].ok * sizeof *all); at += clients[i].ok; }
    qsort(all, ok, sizeof *all, by_value);
    printf("{\"ok\": %ld, \"errors\": %ld, \"rps\": %.1f, \"p50_ms\": %.4f, \"p99_ms\": %.4f, \"writes\": %ld}\n", ok, errors, ok / seconds,
           ok ? all[ok / 2] / 1e6 : 0, ok ? all[ok * 99 / 100] / 1e6 : 0, writes);
    return 0;
}
