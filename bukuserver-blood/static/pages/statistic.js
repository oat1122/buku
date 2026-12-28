{  // "Data created" keeps counting
  const UNITS = {day: 60*60*24, hour: 60*60, minute: 60, second: 1};
  const created = document.getElementById('created');
  (function showAge() {
    let age = Date.now()/1000 - created.dataset.timestamp;
    let unit = (age < 5 ? "" : Object.keys(UNITS).find(k => age >= UNITS[k]));
    created.innerText = (!unit ? "just now" : `${parseInt(age/UNITS[unit])} ${unit}s ago`);
    setTimeout(showAge, 1000 * {second: 1, minute: 15, hour: 60, day: 15*60}[unit||'second']);
  })();
}

// sticky table headers in modals
$('.modal-body').each(function () {
  $('thead', this).css({top: `calc(-${$.css(this, 'padding-top')} - 1px)`});  // +border
});

{  // each table row links to the bookmarks it counts, and so does its slice of the chart
  const COLORS = ['#F7464A', '#46BFBD', '#FDB45C', '#FEDCBA', '#ABCDEF', '#DDDDDD',
                  '#ABCABC', '#4169E1', '#C71585', '#FF4500', '#FEDCBA', '#46BFBD'];
  $('canvas[data-table]').each(function () {
    let rows = $(`#${this.dataset.table} tbody tr`).get();
    let links = rows.map(row => $('a', row).get(0));
    new Chart(this.getContext('2d'), {
      type: 'pie',
      data: {
        datasets: [{data: rows.map(row => Number(row.lastElementChild.innerText)), backgroundColor: COLORS.slice(0, rows.length)}],
        labels: links.map(link => link.innerText.trim()),
      },
      options: {
        onClick (evt, item) {item[0] && (location.href = links[item[0]._index].href)},
      },
    });
  });
}
