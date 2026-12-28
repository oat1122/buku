setTimeout(() => $('.modal-body input:not([type=hidden])')[0]?.focus(), 500);
$(`body.popup .modal a`).attr('target', '_blank');
$('body > .container > :is(#fa_filter, .table.searchable a)').attr('tabindex', 1);
