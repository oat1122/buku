$(document).ready(() => {
  setTimeout(() => $('main form input:not([type=hidden])')[0]?.focus(), 500);
  $(`[data-toggle="tooltip"]`).attr('data-html', 'true').each(function () {
    this.title = this.title.replace(/'(.*?)'/g, `'<strong><code>$1</code></strong>'`)
      .replace(/(?<=^|[^\p{L}])FULL(?=$|[^\p{L}])/gu, `<strong><em>full</em></strong>`);
  }).attr('data-container', 'body').attr('data-trigger', 'hover').tooltip();
});
