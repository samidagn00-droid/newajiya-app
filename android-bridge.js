/* Android bridge: ፋይል ማውረድና ማጋራት በአንድሮይድ ላይ እንዲሰራ ያደርጋል */
(function () {
  var P = window.Capacitor && window.Capacitor.Plugins;
  if (!P || !P.Filesystem || !P.Share) return; // በአሳሽ ላይ ከሆነ ምንም አያደርግም

  function toBase64(bytes) {
    var s = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(s);
  }

  async function writeAndShare(name, b64) {
    var r = await P.Filesystem.writeFile({ path: name, data: b64, directory: 'CACHE' });
    await P.Share.share({ title: name, url: r.uri, dialogTitle: 'ፋይሉን አስቀምጥ ወይም አጋራ' });
  }

  async function save(opts) {
    var data = opts.data;
    var bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
    var b64 = toBase64(bytes);
    var name = String(opts.filename || 'file').replace(/[\\\/:*?"<>|]/g, '_');
    try {
      await writeAndShare(name, b64);
    } catch (e) {
      if (e && /cancel/i.test(String(e.message || e))) return;
      // ስሙ ላይ ችግር ካለ በላቲን ስም እንደገና ይሞክራል
      var ext = (name.match(/\.[A-Za-z0-9]+$/) || [''])[0];
      await writeAndShare('file_' + Date.now() + ext, b64);
    }
  }

  window.claude = window.claude || {};
  if (!window.claude.use) {
    window.claude.use = function (n) {
      return Promise.resolve(n === 'downloads' ? { save: save } : null);
    };
  }

  // የጽሑፍ ማጋራት (ደረሰኝ ጽሑፍ)
  navigator.canShare = function () { return false; }; // ፋይሎች በ save() በኩል ይጋራሉ
  navigator.share = async function (d) {
    try {
      await P.Share.share({ title: d.title, text: d.text, dialogTitle: 'አጋራ' });
    } catch (e) {
      if (e && /cancel/i.test(String(e.message || e))) {
        var err = new Error('canceled'); err.name = 'AbortError'; throw err;
      }
      throw e;
    }
  };
})();
