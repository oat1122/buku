"""Every case group by name."""
from cases import fetch, reads, search, tags, web, writes

GROUPS = {
    'reads': reads.READS, 'ranges': reads.RANGES, 'gaps': reads.GAPS, 'empty': reads.EMPTY, 'generated': reads.GENERATED_ROWS,
    'tags': tags.READS, 'tag-writes': tags.WRITES,
    'search': search.WORDS, 'search-markers': search.MARKERS, 'search-regex': search.REGEX, 'search-delete': writes.SEARCH_DELETE,
    'create': writes.CREATE, 'bodies': writes.BODIES, 'edit': writes.EDIT, 'range-edit': writes.RANGE_EDIT,
    'delete': writes.DELETE, 'delete-gaps': writes.DELETE_GAPS, 'clear': writes.CLEAR, 'range-delete': writes.RANGE_DELETE,
    'range-from-zero': writes.RANGE_FROM_ZERO, 'all-or-nothing': writes.ALL_OR_NOTHING,
    'reorder': writes.REORDER, 'readonly': writes.READONLY,
    'bookmarklet': web.BOOKMARKLET, 'routes': web.ROUTES, 'switch-existing': web.SWITCH_EXISTING, 'switch-any': web.SWITCH_ANY,
    'fetch': fetch.PAGE_DATA, 'fetch-names': fetch.NAMES_ONLY, 'fetch-stored': fetch.STORED, 'refresh': fetch.REFRESH,
    'refresh-empty': fetch.REFRESH_EMPTY,
}
