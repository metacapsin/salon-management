// Reads release.json, so a new version or the Play Store link needs no change to this page or the QR code.
(function () {
  var button = document.getElementById('download')
  var meta = document.getElementById('meta')
  var install = document.getElementById('install')
  var isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

  function unavailable(text) {
    button.textContent = text
    button.removeAttribute('href')
    button.setAttribute('aria-disabled', 'true')
  }

  function ready(text, href) {
    button.textContent = text
    button.href = href
    button.removeAttribute('aria-disabled')
  }

  // Android: "Open Glamaura app" opens the installed app; if it is not installed Chrome stays on this page.
  if (/Android/i.test(navigator.userAgent)) {
    var openApp = document.getElementById('open-app')
    openApp.hidden = false
    openApp.href = 'intent://open#Intent;scheme=glamora;package=com.glamora.salon;S.browser_fallback_url=' + encodeURIComponent(location.origin + '/download') + ';end'
  }

  if (isIos) {
    document.getElementById('ios-note').hidden = false
    button.hidden = true
    install.hidden = true
  }

  fetch('/download/release.json', { cache: 'no-store' })
    .then(function (res) {
      if (!res.ok) throw new Error(res.status)
      return res.json()
    })
    .then(function (r) {
      if (r.playStoreUrl && r.playStoreUrl.indexOf('https://play.google.com/') === 0) {
        install.hidden = true
        ready('Get it on Google Play', r.playStoreUrl)
        return
      }
      if (!r.apkUrl) return unavailable('Download coming soon')
      ready('Download for Android', r.apkUrl)
      var parts = ['Version ' + r.version]
      if (r.sizeBytes) parts.push(Math.round(r.sizeBytes / 1048576) + ' MB')
      if (r.minAndroid) parts.push('Android ' + r.minAndroid + ' or newer')
      if (r.updatedOn) parts.push('Updated ' + r.updatedOn)
      meta.textContent = parts.join(' · ')
    })
    .catch(function () {
      unavailable('Download is not available right now')
      meta.textContent = 'Please refresh the page in a moment.'
    })
})()
