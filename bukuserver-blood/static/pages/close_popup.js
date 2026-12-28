// The bookmarklet window closes itself when it leaves the create/edit/details pages.
(document.currentScript.dataset.popup || (opener && (opener !== window))) && close();
