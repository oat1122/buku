"""Starts and stops the servers under test, each on its own copy of a database."""
import os
import pathlib
import shlex
import shutil
import subprocess
import time
import urllib.error
import urllib.request

BENCH = pathlib.Path(__file__).resolve().parent
WORK = BENCH / 'work'
FIRST_PORT = int(os.getenv('BENCH_PORT', '5001'))
# Databases and logs of one run; runs on different ports can go side by side.
RUN = WORK / f'run-{FIRST_PORT}'
_GUNICORN = pathlib.Path(os.getenv('BENCH_VENV', str(BENCH / '.venv'))) / 'bin/gunicorn'

# Server commands; {port} is filled in. Both find the database in BUKUSERVER_DB_FILE.
PYTHON = (f"{shlex.quote(str(_GUNICORN))} -w 1 -k gthread --threads {os.getenv('GUNICORN_THREADS', '1')} "
          "-b 127.0.0.1:{port} 'bukuserver.server:create_app()'")
BLOOD = f"{shlex.quote(str(WORK / 'bukuserver_blood'))} {{port}} {shlex.quote(str(BENCH.parent))}"


class Server:
    def __init__(self, name, command, *, port):
        self.name, self.command, self.port = name, command, port
        self.db = RUN / name / 'bookmarks.db'
        self.env, self.proc = {}, None

    @property
    def url(self):
        return f'http://127.0.0.1:{self.port}'

    @property
    def log(self):
        return RUN / f'{self.name}.log'

    def start(self, seed, env=None):
        """Starts on a fresh copy of `seed`; returns the seconds until the first answer."""
        shutil.rmtree(self.db.parent, ignore_errors=True)
        self.db.parent.mkdir(parents=True)
        shutil.copy(seed, self.db)
        self.log.unlink(missing_ok=True)
        self.env = env or {}
        return self.restart()

    def restart(self):
        """Starts on the database as it is."""
        words = [word.format(port=self.port) for word in shlex.split(self.command)]
        env = {**{key: value for key, value in os.environ.items() if not key.startswith('BUKUSERVER_')},
               'BUKUSERVER_DB_FILE': str(self.db), **self.env}
        began = time.perf_counter()
        with open(self.log, 'a', encoding='utf-8') as log:
            # No terminal: buku would wait for an answer to its prompts.
            self.proc = subprocess.Popen(words, env=env, cwd=WORK, stdin=subprocess.DEVNULL, stdout=log, stderr=log)
        while time.perf_counter() - began < 15:
            try:
                with urllib.request.urlopen(f'{self.url}/api/bookmarks/1', timeout=1):
                    return time.perf_counter() - began
            except urllib.error.HTTPError:
                return time.perf_counter() - began
            except (urllib.error.URLError, ConnectionError):
                if self.proc.poll() is not None:
                    break
                time.sleep(0.005)
        self.proc.kill()
        raise RuntimeError(f'{self.name} did not start, see {self.log}')

    def has_died(self):
        return self.proc.poll() is not None

    def stop(self):
        if self.proc and not self.has_died():
            self.proc.terminate()
            try:
                self.proc.wait(10)
            except subprocess.TimeoutExpired:
                self.proc.kill()
                self.proc.wait()
