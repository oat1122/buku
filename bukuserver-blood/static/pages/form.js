{  // horizontal layout of the record forms; runs again each time a form is loaded into the modal window
  const isPopup = document.body.matches('.popup');
  $('.submit-row').append($('.delete-form'));
  $('.admin-form .form-group').each(function () {
    if ($('.submit-row', this).length > 0 || isPopup) {
      $('.submit-row', this).addClass(isPopup ? 'col-md-12' : 'offset-md-2');
    } else if ($('input[type=checkbox]', this).length > 0) {
      $('label', this).addClass('form-row').css({cursor: 'pointer'}).html(`<span>${ $('label', this).html() }</span>`);
      $('label span', this).addClass('col-md-2 col-form-label text-right d-inline-block');
      $('input', this).appendTo($('label', this));
    } else {
      $(this).addClass('form-row');
      $('input, textarea, select', this).addClass('col-md-10');
      $('label', this).addClass('col-md-2 col-form-label text-right');
    }
  });
  const scope = document.querySelector('.modal.show, .modal-body') ? '.modal-body' : 'body';
  setTimeout(() => $(`${scope} input:not([type=hidden])`)[0]?.focus(), 500);
}
