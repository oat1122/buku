$(document).ready(() => {
  document.activeElement?.blur();
  addCustomPageSize();
  showReorderButton();
});

$(document).on('click', '#modal-random', () => $('#fa_modal_window .modal-content').load($('#random').attr('href')));
$(document).on('click', '#refresh-link', () => (document.getElementById('refresh').submit(), false));
$(document).on('click', '[data-swap]', function () {
  let {swap: rowId, count} = this.dataset;
  return askSwapTarget(this.form.id2, Number(rowId), Number(count));
});

function askSwapTarget(input, rowId, maxId) {
  let id = input.value = prompt(`Swap record #${rowId} with record #`, rowId) || "";
  let error = (!id                       ? "" :
               !/^[1-9][0-9]*$/.test(id) ? `Not a valid record index: '${id}'` :
               id > maxId                ? `There are only ${maxId} records in total!` :
               id == `${rowId}`          ? "Swapping a record with itself has no effect!" : null);
  error && alert(error);
  return (error == null);
}

function showReorderButton() {
  let button = document.getElementById('reorderButton');
  let filters = JSON.parse($('#active-filters-data').text());
  if (!button || !filters.length || !filters.every(x => x[1] == 'order')) return;
  let hide = () => button.classList.add('d-none');
  button.classList.remove('d-none');
  $('#reorder [name=filters]').val(JSON.stringify(filters));
  $('a', button).on('click', () => (confirm("Save this order in DB?") && $('#reorder').trigger('submit'), false));
  $(`.field-filters .filter, .filters .remove-filter`).on('click', hide);
  $(`.filters select`).on('change', hide);
  $(`.filters input`).on('input', hide);
}

function addCustomPageSize() {
  let pageSize = url => new URL(url).searchParams.get('page_size');
  let menu = $('#page-sizes');
  $('a', menu).last().clone().text("custom").removeClass('active').attr('href', '#').on('click', () => {
    let page = prompt("Set custom page size (empty for default)", pageSize(location) || '');
    if (Number(page) || (page == "")) {
      let search = new URL(location).searchParams;
      (page ? search.set('page_size', page) : search.delete('page_size'));
      location.search = search;
    } else if (page != null)
      alert(`Invalid page size: "${page}"`);
    return false;
  }).appendTo(menu);
}
