{
  const POPUP = document.currentScript.dataset.popup || (opener && (opener !== window)) || '';
  POPUP && (document.body.classList.add('popup'), setTimeout(() => {
    $(`.nav-tabs a:not([href^='javascript:'])`).each((_, e) => {e.href += `&popup=${encodeURIComponent(POPUP)}`});
    $(`.submit-row .btn-danger`).on('click', () => close());
    $(`.delete-form`).prepend($(`<input type="hidden" name="popup">`).val(POPUP));
    $(`.table.searchable a`).attr('target', '_blank');
  }));
}
