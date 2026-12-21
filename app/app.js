/* webOSTV.js 1.2.13 — biblioteca oficial de LG Electronics para apps de webOS TV.
   Licencia Apache-2.0 (https://www.apache.org/licenses/LICENSE-2.0). Se incluye sin cambios. */
!function(){"use strict";var e={d:function(n,t){for(var o in t)e.o(t,o)&&!e.o(n,o)&&Object.defineProperty(n,o,{enumerable:!0,get:t[o]})},o:function(e,n){return Object.prototype.hasOwnProperty.call(e,n)},r:function(e){"undefined"!=typeof Symbol&&Symbol.toStringTag&&Object.defineProperty(e,Symbol.toStringTag,{value:"Module"}),Object.defineProperty(e,"__esModule",{value:!0})}},n={};e.r(n),e.d(n,{deviceInfo:function(){return R},fetchAppId:function(){return t},fetchAppInfo:function(){return r},fetchAppRootPath:function(){return i},keyboard:function(){return z},libVersion:function(){return H},platform:function(){return T},platformBack:function(){return s},service:function(){return v},systemInfo:function(){return E}});var t=function(){return window.PalmSystem&&window.PalmSystem.identifier?window.PalmSystem.identifier.split(" ")[0]:""},o={},r=function(e,n){if(0===Object.keys(o).length){var r=function(n,r){if(!n&&r)try{o=JSON.parse(r),e&&e(o)}catch(n){console.error("Unable to parse appinfo.json file for",t()),e&&e()}else e&&e()},i=new window.XMLHttpRequest;i.onreadystatechange=function(){4===i.readyState&&(i.status>=200&&i.status<300||0===i.status?r(null,i.responseText):r({status:404}))};try{i.open("GET",n||"appinfo.json",!0),i.send(null)}catch(e){r({status:404})}}else e&&e(o)},i=function(){var e=window.location.href;if("baseURI"in window.document)e=window.document.baseURI;else{var n=window.document.getElementsByTagName("base");n.length>0&&(e=n[0].href)}var t=e.match(/.*:\/\/[^#]*\//);return t?t[0]:""},s=function(){if(window.PalmSystem&&window.PalmSystem.platformBack)return window.PalmSystem.platformBack()};function u(e){return u="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(e){return typeof e}:function(e){return e&&"function"==typeof Symbol&&e.constructor===Symbol&&e!==Symbol.prototype?"symbol":typeof e},u(e)}function a(e,n){var t=Object.keys(e);if(Object.getOwnPropertySymbols){var o=Object.getOwnPropertySymbols(e);n&&(o=o.filter(function(n){return Object.getOwnPropertyDescriptor(e,n).enumerable})),t.push.apply(t,o)}return t}function c(e){for(var n=1;n<arguments.length;n++){var t=null!=arguments[n]?arguments[n]:{};n%2?a(Object(t),!0).forEach(function(n){l(e,n,t[n])}):Object.getOwnPropertyDescriptors?Object.defineProperties(e,Object.getOwnPropertyDescriptors(t)):a(Object(t)).forEach(function(n){Object.defineProperty(e,n,Object.getOwnPropertyDescriptor(t,n))})}return e}function l(e,n,t){return(n=f(n))in e?Object.defineProperty(e,n,{value:t,enumerable:!0,configurable:!0,writable:!0}):e[n]=t,e}function f(e){var n=function(e){if("object"!=u(e)||!e)return e;var n=e[Symbol.toPrimitive];if(void 0!==n){var t=n.call(e,"string");if("object"!=u(t))return t;throw new TypeError("@@toPrimitive must return a primitive value.")}return String(e)}(e);return"symbol"==u(n)?n:n+""}var d={},m=function(){return e=function e(){!function(e,n){if(!(e instanceof n))throw new TypeError("Cannot call a class as a function")}(this,e),this.bridge=null,this.cancelled=!1,this.subscribe=!1},n=[{key:"send",value:function(e){var n=e.service,t=void 0===n?"":n,o=e.method,r=void 0===o?"":o,i=e.parameters,s=void 0===i?{}:i,u=e.onSuccess,a=void 0===u?function(){}:u,l=e.onFailure,f=void 0===l?function(){}:l,m=e.onComplete,p=void 0===m?function(){}:m,v=e.subscribe,g=void 0!==v&&v;if(!window.PalmServiceBridge){var y={errorCode:-1,errorText:"PalmServiceBridge is not found.",returnValue:!1};return f(y),p(y),console.error("PalmServiceBridge is not found."),this}this.ts&&d[this.ts]&&delete d[this.ts];var w,b=c({},s);return this.subscribe=g,this.subscribe&&(b.subscribe=this.subscribe),b.subscribe&&(this.subscribe=b.subscribe),this.ts=Date.now(),d[this.ts]=this,this.bridge=new PalmServiceBridge,this.bridge.onservicecallback=this.callback.bind(this,a,f,p),this.bridge.call(("/"!==(w=t).slice(-1)&&(w+="/"),w+r),JSON.stringify(b)),this}},{key:"callback",value:function(){var e=arguments.length>0&&void 0!==arguments[0]?arguments[0]:function(){},n=arguments.length>1&&void 0!==arguments[1]?arguments[1]:function(){},t=arguments.length>2&&void 0!==arguments[2]?arguments[2]:function(){},o=arguments.length>3&&void 0!==arguments[3]?arguments[3]:"";if(!this.cancelled){var r={};try{r=JSON.parse(o)}catch(e){r={errorCode:-1,errorText:o,returnValue:!1}}var i=r,s=i.errorCode,u=i.returnValue;s||!1===u?(r.returnValue=!1,n(r)):(r.returnValue=!0,e(r)),t(r),this.subscribe||this.cancel()}}},{key:"cancel",value:function(){this.cancelled=!0,null!==this.bridge&&(this.bridge.cancel(),this.bridge=null),this.ts&&d[this.ts]&&delete d[this.ts]}}],n&&function(e,n){for(var t=0;t<n.length;t++){var o=n[t];o.enumerable=o.enumerable||!1,o.configurable=!0,"value"in o&&(o.writable=!0),Object.defineProperty(e,f(o.key),o)}}(e.prototype,n),Object.defineProperty(e,"prototype",{writable:!1}),e;var e,n}(),p={request:function(){var e=c({service:arguments.length>0&&void 0!==arguments[0]?arguments[0]:""},arguments.length>1&&void 0!==arguments[1]?arguments[1]:{});return(new m).send(e)}},v=p;function g(e){return g="function"==typeof Symbol&&"symbol"==typeof Symbol.iterator?function(e){return typeof e}:function(e){return e&&"function"==typeof Symbol&&e.constructor===Symbol&&e!==Symbol.prototype?"symbol":typeof e},g(e)}var y={};if("object"===("undefined"==typeof window?"undefined":g(window))&&window.PalmSystem){if(window.navigator.userAgent.indexOf("SmartWatch")>-1)y.watch=!0;else if(window.navigator.userAgent.indexOf("SmartTV")>-1||window.navigator.userAgent.indexOf("Large Screen")>-1)y.tv=!0;else{try{var w=JSON.parse(window.PalmSystem.deviceInfo||"{}");if(w.platformVersionMajor&&w.platformVersionMinor){var b=Number(w.platformVersionMajor),h=Number(w.platformVersionMinor);b<3||3===b&&h<=0?y.legacy=!0:y.open=!0}}catch(e){y.open=!0}window.Mojo=window.Mojo||{relaunch:function(){}},window.PalmSystem.stageReady&&window.PalmSystem.stageReady()}if(window.navigator.userAgent.indexOf("Chr0me")>-1||window.navigator.userAgent.indexOf("Chrome")>-1){var S=window.navigator.userAgent.indexOf("Chr0me")>-1?window.navigator.userAgent.indexOf("Chr0me"):window.navigator.userAgent.indexOf("Chrome"),O=window.navigator.userAgent.slice(S).indexOf(" "),V=window.navigator.userAgent.slice(S+7,S+O).split(".");y.chrome=Number(V[0])}else y.chrome=0}else y.unknown=!0;var T=y,P={},k={},j=!1,A=!1,C=!1,D=[];function x(e){A&&C?(D.length&&(D.forEach(function(n){n!==e&&n(P)}),D=[]),e(P)):D.push(e)}function M(e){k.soundOutput&&0===k.soundOutput.indexOf("external_arc")&&"external_arc_sound_alive"!==k.soundOutput?e(!0):!k.soundOutput||0!==k.soundOutput.indexOf("tv_")&&"external_arc_sound_alive"!==k.soundOutput?e(null):e(!1)}function N(e){"auto"===k.soundOutputDigital||"passThrough"===k.soundOutputDigital?e(!0):e(!1)}function _(e,n){P.dolbyAtmos!==e&&(P.dolbyAtmos=e,A=!0,x(n))}function B(e){!function(e){P.sdkVersion&&e(P.sdkVersion.split(".")),(new m).send({service:"luna://com.webos.service.tv.systemproperty",method:"getSystemInfo",parameters:{keys:["sdkVersion"]},onSuccess:function(n){P.sdkVersion=n.sdkVersion||P.sdkVersion,e(P.sdkVersion.split("."))},onFailure:function(){e([0,0,0])}})}(function(n){parseInt(n[0],10)>=5?(new m).send({service:"luna://com.webos.service.arccontroller",method:"getARCState",subscribe:!0,onComplete:function(n){M(function(t){(t||!k.dolbyAtmosConfig&&"tv_speaker_external_arc_harmony"===k.soundOutput)&&N(function(t){_(!!t&&n.returnValue&&("ATMOS"===n.arcProfile||!0===n.earcATMOS),e)})})},onFailure:function(){console.log("[webOSTV.js] getARCState failed"),_(!1,e)}}):(new m).send({service:"luna://com.webos.service.eim",method:"getAllInputStatus",subscribe:!0,onComplete:function(n){M(function(t){!t&&(k.dolbyAtmosConfig||"tv_speaker_external_arc_harmony"!==k.soundOutput&&void 0!==k.soundOutput)||N(function(t){_(!!t&&n.returnValue&&!0===n.atmosDevice,e)})})},onFailure:function(){console.log("[webOSTV.js] getAllInputStatus failed"),_(!1,e)}})})}function I(e){void 0===k.dolbyAtmosConfig?(new m).send({service:"luna://com.webos.service.config",method:"getConfigs",parameters:{configNames:["tv.config.supportDolbyTVATMOS","tv.model.soundModeType"]},onComplete:function(n){k.dolbyAtmosConfig=n.configs?n.configs["tv.config.supportDolbyTVATMOS"]||"Dolby Atmos"===n.configs["tv.model.soundModeType"]:"failure",I(e)}}):!0===k.dolbyAtmosConfig?_(!0,e):!1===k.dolbyAtmosConfig?"tv_speaker_external_arc_harmony"===k.soundOutput?N(function(n){n?B(e):_(!1,e)}):void 0===k.soundOutput?(console.log("[webOSTV.js] soundOutput value is",k.soundOutput),B(e)):_(!1,e):(console.log("[webOSTV.js] dolbyAtmos config is",k.dolbyAtmosConfig),_(!1,e))}var R=function(e){!function(e){(new m).send({service:"luna://com.webos.settingsservice",method:"getSystemSettings",parameters:{category:"sound",keys:["soundOutput","soundOutputDigital"]},subscribe:!0,onSuccess:function(n){n.settings?(k.soundOutput=n.settings.soundOutput||k.soundOutput,k.soundOutputDigital=n.settings.soundOutputDigital||k.soundOutputDigital,n.settings.soundOutput?(k.soundOutput=n.settings.soundOutput,M(function(n){n?N(function(n){n?B(e):_(!1,e)}):!1===n?I(e):_(!1,e)})):n.settings.soundOutputDigital&&M(function(n){(n||"tv_speaker_external_arc_harmony"===k.soundOutput&&!0!==k.dolbyAtmosConfig)&&N(function(n){n?B(e):_(!1,e)})})):_(!1,e)},onFailure:function(){console.log("[webOSTV.js] getSystemSettings(soundOutput) failed"),I(e)}})}(e),j?x(e):(j=!0,function(){try{var e=JSON.parse(window.PalmSystem.deviceInfo);P.modelName=e.modelName,P.version=e.platformVersion,P.versionMajor=e.platformVersionMajor,P.versionMinor=e.platformVersionMinor,P.versionDot=e.platformVersionDot,P.screenWidth=e.screenWidth,P.screenHeight=e.screenHeight}catch(e){P.modelName="webOS Device"}P.screenHeight=P.screenHeight||window.screen.height,P.screenWidth=P.screenWidth||window.screen.width}(),T.tv?(P.uhd=!1,P.uhd8K=!1,P.hdr10=!1,P.dolbyVision=!1,P.brandName="LG",P.manufacturer="LG Electronics",P.platformBizType="LG",P.tuner=!0,function(e){(new m).send({service:"luna://com.webos.service.config",method:"getConfigs",parameters:{configNames:["com.webos.app.home.uiStyle","com.webos.service.utp.supportTunerless","tv.config.supportDolbyHDRContents","tv.hw.ddrSize","tv.hw.displayType","tv.hw.panelResolution","tv.model.mainboardMaker","tv.model.modelname","tv.model.supportHDR","tv.model.supportTemp8K","tv.model.TVBrandName","tv.model.TVManufacturer","tv.nyx.firmwareVersion","tv.nyx.platformVersion","wee.platformBizType"]},onComplete:function(n){if(n.configs){if(P.modelName=n.configs["tv.model.modelname"]||P.modelName,n.configs["tv.nyx.firmwareVersion"]&&"0.0.0"!==n.configs["tv.nyx.firmwareVersion"]||(n.configs["tv.nyx.firmwareVersion"]=n.configs["tv.nyx.platformVersion"]),n.configs["tv.nyx.firmwareVersion"]){P.version=n.configs["tv.nyx.firmwareVersion"];for(var t=P.version.split("."),o=["versionMajor","versionMinor","versionDot"],r=0;r<o.length;r+=1)try{P[o[r]]=parseInt(t[r],10)}catch(e){P[o[r]]=t[r]}}P.sdkVersion=n.configs["tv.nyx.platformVersion"]||P.sdkVersion,P.uhd="UD"===n.configs["tv.hw.panelResolution"]||"8K"===n.configs["tv.hw.panelResolution"],P.uhd8K="8K"===n.configs["tv.hw.panelResolution"]||!0===n.configs["tv.model.supportTemp8K"],P.oled="OLED"===n.configs["tv.hw.displayType"],P.ddrSize=n.configs["tv.hw.ddrSize"],P.hdr10=!0===n.configs["tv.model.supportHDR"],P.dolbyVision=!0===n.configs["tv.config.supportDolbyHDRContents"],P.brandName=n.configs["tv.model.TVBrandName"]||P.brandName,P.manufacturer=n.configs["tv.model.TVManufacturer"]||P.manufacturer,P.mainboardMaker=n.configs["tv.model.mainboardMaker"],n.configs["wee.platformBizType"]?P.platformBizType=n.configs["wee.platformBizType"]:"WEE"===n.configs["com.webos.app.home.uiStyle"]&&(P.platformBizType="wee"),n.configs["com.webos.service.utp.supportTunerless"]&&(P.tuner=!1)}!function(e,n){e?parseInt(e.split(".")[0],10)>=11?function(e){(new m).send({service:"luna://com.webos.service.systemprofile",method:"getProfiles",subscribe:!0,parameters:{names:["tunerless"]},onComplete:function(n){n.profiles&&n.profiles.tunerless?e(!n.profiles.tunerless.support):(n.missingProfiles&&n.missingProfiles.includes("tunerless"),e(!0))}})}(n):function(e){(new m).send({service:"luna://com.webos.service.config",method:"getConfigs",parameters:{configNames:["profile.list"]},onComplete:function(n){var t=n.configs&&n.configs["profile.list"];t&&t.includes("tunerless")?e(!1):e(!0)}})}(n):n(!0)}(P.sdkVersion,function(t){P.tuner=P.tuner&&t,!n.returnValue||function(e){var n=["com.webos.app.home.uiStyle","com.webos.service.utp.supportTunerless","tv.model.mainboardMaker","tv.model.supportTemp8K","tv.model.TVBrandName","tv.model.TVManufacturer","wee.platformBizType"],t=!1;if(e&&Array.isArray(e))for(var o=0;o<e.length;o+=1)if(!n.includes(e[o])){t=!0;break}return t}(n.missingConfigs)?function(e){(new m).send({service:"luna://com.webos.service.tv.systemproperty",method:"getSystemInfo",parameters:{keys:["ddrSize","firmwareVersion","modelName","OLED","sdkVersion","UHD"]},onComplete:function(n){if(P.modelName=n.modelName||P.modelName,P.sdkVersion=n.sdkVersion||P.sdkVersion,P.uhd=n.UHD?"true"===n.UHD:P.uhd,P.oled=n.OLED?"true"===n.OLED:P.oled,P.ddrSize=n.ddrSize||P.ddrSize,n.firmwareVersion&&"0.0.0"!==n.firmwareVersion||(n.firmwareVersion=n.sdkVersion),n.firmwareVersion){P.version=n.firmwareVersion;for(var t=P.version.split("."),o=["versionMajor","versionMinor","versionDot"],r=0;r<o.length;r+=1)try{P[o[r]]=parseInt(t[r],10)}catch(e){P[o[r]]=t[r]}}C=!0,x(e)}})}(e):(C=!0,x(e))})}})}(e)):(C=!0,x(e)))},z={isShowing:function(){return PalmSystem&&PalmSystem.isKeyboardVisible}},E=function(){var e={};if(window.PalmSystem){if(window.PalmSystem.country){var n=JSON.parse(window.PalmSystem.country);e.country=n.country,e.smartServiceCountry=n.smartServiceCountry}window.PalmSystem.timeZone&&(e.timezone=window.PalmSystem.timeZone)}return e},H="1.2.13";window.webOS=n}();
/* YarcoTV 4 — escrito desde cero para LG webOS 2 y 3 (ES5, sin librerías).
   Idea central: igual que IPTV Smarters, el video va DIRECTO al reproductor de la TV
   (sin servicio, sin proxy, sin convertir). A la TV no se le pregunta nada mientras
   el video carga; los idiomas se piden cuando el video ya avanza. */
(function () {
  'use strict';
  var VERSION = '4.2.17';
  /* versión de fábrica: a la que se puede volver desde Ajustes si una actualización futura falla */
  /* versión de fábrica = la estable elegida por el usuario (4.2.8). Vive en la rama estable-4.2.8, que no se toca nunca */
  var FAB_VER = '4.2.8';
  var FAB_URL = window.RT_FABURL || 'https://raw.githubusercontent.com/rissolay1/yarcotv/estable-' + FAB_VER + '/app/';
  var UPD = 'https://raw.githubusercontent.com/rissolay1/yarcotv/main/app/';
  var KEY = { L: 37, U: 38, R: 39, D: 40, OK: 13, BACK: 461, ESC: 27, BS: 8, PLAY: 415, PAUSE: 19, PP: 10252, STOP: 413,
    FF: 417, RW: 412, CHU: 33, CHD: 34, RED: 403, GREEN: 404, YELLOW: 405, BLUE: 406 };

  /* ---------- utilidades ---------- */
  function $(id) { return document.getElementById(id); }
  /* íconos dibujados con CSS: la letra de las TVs LG antiguas no trae ☰ ↺ ⓘ ✓ y salían como cuadritos */
  var ICONS = { '\u2630': 'ic-list', '\u21BA': 'ic-redo', '\u24D8': 'ic-info', '\u2713': 'ic-check', '\uFF0B': 'ic-plus' };
  /* «Desde el inicio»: flecha circular con un triángulo de reproducir, dibujada en SVG */
  var SVG_REDO = '<svg class="svgi" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 4.5V1.6L7.4 5.8 12 10V7a5.6 5.6 0 1 1-5.6 5.6H4A8 8 0 1 0 12 4.5z"/>' +
    '<path fill="currentColor" d="M10.4 9.9v5.4l4.4-2.7z"/></svg>';
  function icons(html) {
    return String(html).replace(/[\u2630\u21BA\u24D8\u2713\uFF0B]/g, function (c) { return c === '\u21BA' ? SVG_REDO : '<i class="ico ' + ICONS[c] + '"></i>'; });
  }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) { e.className = cls; } if (html != null) { e.innerHTML = icons(html); } return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function now() { return new Date().getTime(); }
  function cls(e, c, on) { if (!e) { return; } var s = ' ' + e.className + ' ', h = s.indexOf(' ' + c + ' ') >= 0; if (on && !h) { e.className = (e.className + ' ' + c).replace(/^\s+/, ''); } else if (!on && h) { e.className = s.replace(' ' + c + ' ', ' ').replace(/^\s+|\s+$/g, ''); } }
  function tf(e, x, y) { var v = 'translate3d(' + (x || 0) + 'px,' + (y || 0) + 'px,0)'; e.style.webkitTransform = v; e.style.transform = v; }
  function rem() { return parseFloat(document.documentElement.style.fontSize) || 20; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clock(s) {
    s = Math.max(0, Math.floor(s || 0));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return h ? h + ':' + pad(m) + ':' + pad(x) : m + ':' + pad(x);
  }
  /* carátulas de TMDB en tamaño chico (w300) y fondos en w780: menos memoria gráfica en la TV */
  function small(url, w) { return String(url || '').replace(/(image\.tmdb\.org\/t\/p\/)(original|w\d+)\//, '$1' + (w || (esWebOS2 ? 'w185' : 'w300')) + '/'); }
  function bg(e, url) { if (e) { e.style.backgroundImage = url ? 'url("' + String(url).replace(/"/g, '%22') + '")' : ''; } }
  function cleanName(s) { return String(s || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  var toastT = 0;
  function toast(msg, ms) {
    var t = $('toast'); if (!t) { return; }
    t.innerHTML = '<span>' + esc(msg) + '</span>'; cls(t, 'on', true);
    clearTimeout(toastT); toastT = setTimeout(function () { cls(t, 'on', false); }, ms || 3500);
  }

  /* pedido HTTP con tiempo límite */
  function http(url, ms, ok, fail) {
    var x = new XMLHttpRequest(), done = false;
    function end(err, txt) { if (done) { return; } done = true; clearTimeout(tm); if (err) { if (fail) { fail(err); } } else { ok(txt); } }
    var tm = setTimeout(function () { try { x.abort(); } catch (e) {} end('el servidor no respondió a tiempo'); }, ms);
    try {
      x.open('GET', url, true);
      x.onreadystatechange = function () {
        if (x.readyState !== 4) { return; }
        if (x.status >= 200 && x.status < 300 || (x.status === 0 && x.responseText)) { end(null, x.responseText); }
        else { end(x.status ? 'error ' + x.status : 'sin conexión'); }
      };
      x.send(null);
    } catch (e) { end('sin conexión'); }
    return { abort: function () { if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e2) {} } };
  }
  function httpJson(url, ms, ok, fail) {
    return http(url, ms, function (t) { var d; try { d = JSON.parse(t); } catch (e) { if (fail) { fail('respuesta no válida'); } return; } ok(d); }, fail);
  }

  /* servicios del sistema de la TV (solo se usan con el video YA reproduciendo) */
  function luna(uri, params, cb) {
    if (typeof PalmServiceBridge === 'undefined') { if (cb) { cb(null); } return null; }
    try {
      var b = new PalmServiceBridge();
      b.onservicecallback = function (m) { var r = null; try { r = JSON.parse(m); } catch (e) {} if (cb) { cb(r); } };
      b.call(uri, JSON.stringify(params || {}));
      return b;
    } catch (e) { if (cb) { cb(null); } return null; }
  }

  /* ---------- plataforma (con webOSTV.js de LG) ----------
     ¿Es una TV LG? y ¿qué tan vieja? webOS 1/2 no tienen "Chrome" en el navegador; webOS 3 = Chrome 38. */
  var UA = navigator.userAgent || '';
  var OLDWK = !/Chrome\//.test(UA) && /AppleWebKit\/53\d/.test(UA);
  var CHROME = (/Chrome\/(\d+)/.exec(UA) || [0, 0])[1] | 0;
  var WEBOS = window.webOS || null;
  var IS_TV = typeof window.PalmSystem !== 'undefined' || !!(WEBOS && WEBOS.platform && WEBOS.platform.tv);
  var DEV = { model: '', sdk: '' };
  /* ---------- esWebOS2: TVs con el navegador Chrome 38 (o WebKit 538 sin Chrome) ----------
     Solo con esta bandera se activan los arreglos de video y el modo ligero; en TVs más nuevas nada cambia.
     Ajustes › «Modo ligero» permite forzarlo (v4_w2 = 'on' / 'off'). */
  var esWebOS2 = false;
  function w2Detect() {
    var f = store.get('v4_w2', ''), auto = UA.indexOf('Chrome/38') !== -1 || OLDWK || /^[12]\./.test(DEV.sdk || '');
    if (window.RT_W2 != null) { f = window.RT_W2 ? 'on' : 'off'; }
    esWebOS2 = f === 'on' ? true : f === 'off' ? false : auto;
    W2AUTO = auto;
    try { cls(document.documentElement, 'webos2', esWebOS2); if (document.body) { cls(document.body, 'webos2', esWebOS2); } } catch (e) {}
    return esWebOS2;
  }
  var W2AUTO = false;
  /* se pide una sola vez al arrancar (nunca durante un video) */
  function devLoad() {
    try { if (IS_TV && WEBOS && WEBOS.deviceInfo) { WEBOS.deviceInfo(function (d) { DEV.model = (d && d.modelName) || ''; DEV.sdk = (d && (d.sdkVersion || d.version)) || ''; w2Detect(); }); } } catch (e) {}
  }
  /* salir de la app como pide LG (tecla Atrás en el inicio) */
  function appExit() {
    /* window.close() cierra la app de verdad (platformBack solo la mandaba al fondo y quedaba abierta);
       si la TV no la cierra, se vuelve al menú de LG como antes */
    try { window.close(); } catch (e3) {}
    setTimeout(function () {
      try { if (WEBOS && WEBOS.platformBack) { WEBOS.platformBack(); return; } } catch (e) {}
      try { if (window.PalmSystem && PalmSystem.platformBack) { PalmSystem.platformBack(); } } catch (e2) {}
    }, 400);
  }

  /* ---------- contenido para adultos: siempre oculto ---------- */
  var ADULT = /(^|[^a-z])(xxx|porn|porno|adult|adults|adultos?|\+ ?18|18 ?\+|hentai|erotic|er[oó]tic[oa]s?|playboy|brazzers|onlyfans|hustler)([^a-z]|$)|para adultos|adult swim|hot ?club|sexy ?hot/i;
  function adult(name) { return ADULT.test(String(name || '')); }

  /* ================= listas IPTV (cuenta Xtream) ================= */
  var accts = store.get('tl_accts', []);          /* las mismas listas que ya guardó la versión anterior */
  if (!accts || !accts.length) { accts = []; }
  var acct = null, uinfo = null, SRC = 'x';
  function srcKey(a) { var s = String(a.host || '').replace(/\/+$/, '').toLowerCase() + '|' + a.user, h = 5381; for (var i = 0; i < s.length; i++) { h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; } return h.toString(36); }
  function normHost(h) {
    h = cleanName(h).replace(/\/+$/, '');
    if (h && !/^https?:\/\//i.test(h)) { h = 'http://' + h; }
    return h.replace(/\/(get\.php|player_api\.php).*$/i, '');
  }
  /* acepta "http://host:80  usuario : clave" o un enlace get.php?username=..&password=.. */
  function parseAccount(txt) {
    txt = cleanName(txt);
    var m = /^(https?:\/\/[^\s?]+)\/(?:get|player_api)\.php\?[^\s]*username=([^&\s]+)[^\s]*password=([^&\s]+)/i.exec(txt);
    if (m) { return { host: normHost(m[1]), user: decodeURIComponent(m[2]), pass: decodeURIComponent(m[3]) }; }
    return null;
  }
  function api(action, extra) {
    return acct.host + '/player_api.php?username=' + encodeURIComponent(acct.user) + '&password=' + encodeURIComponent(acct.pass) +
      (action ? '&action=' + action : '') + (extra || '');
  }
  function login(a, ok, fail) {
    var prev = acct; acct = a;
    httpJson(api(''), 25000, function (d) {
      var u = d && d.user_info;
      if (!u) { acct = prev; fail('Ese servidor no respondió como una lista Xtream. Revisa la dirección y el puerto.'); return; }
      if (String(u.auth) !== '1') { acct = prev; fail('Usuario o contraseña incorrectos.'); return; }
      if (u.status && u.status !== 'Active') { acct = prev; fail('La cuenta no está activa (' + u.status + ').'); return; }
      uinfo = u; SRC = srcKey(a); clearCache();
      var out = [{ host: a.host, user: a.user, pass: a.pass }];
      for (var i = 0; i < accts.length; i++) { if (!(accts[i].host === a.host && accts[i].user === a.user)) { out.push(accts[i]); } }
      accts = out.slice(0, 10); store.set('tl_accts', accts);
      ok();
    }, function (e) { acct = prev; fail('No se pudo conectar con la lista (' + e + '). Revisa el internet de la TV.'); });
  }
  function acctLabel(a) { return String(a.host || '').replace(/^https?:\/\//, '').replace(/:80$/, '') + ' · ' + a.user; }

  /* ---------- catálogo, con memoria limitada para no llenar la TV ---------- */
  var CACHE = {}, CORDER = [];
  function clearCache() { CACHE = {}; CORDER = []; INFO = {}; }
  function remember(k, v) { if (!CACHE[k]) { CORDER.push(k); } CACHE[k] = v; while (CORDER.length > 24) { delete CACHE[CORDER.shift()]; } }
  var WAIT = {}, XH = {};
  /* si el usuario sigue moviéndose, el pedido que ya no se necesita se corta (xhr.abort) */
  function cancelKey(k) { if (k && WAIT[k] && XH[k] && WAIT[k].length === 1) { XH[k].abort(); delete WAIT[k]; delete XH[k]; } }
  function cached(k, url, ms, map, cb) {
    if (CACHE[k]) { cb(null, CACHE[k]); return; }
    if (WAIT[k]) { WAIT[k].push(cb); return; }
    WAIT[k] = [cb];
    var mine = SRC;
    XH[k] = httpJson(url, ms, function (d) {
      delete XH[k]; if (!WAIT[k]) { return; }
      var v = []; try { v = map(d) || []; } catch (e) { v = []; }
      var w = WAIT[k]; delete WAIT[k];
      if (mine === SRC) { remember(k, v); }
      for (var i = 0; i < w.length; i++) { w[i](null, v); }
    }, function (e) { delete XH[k]; var w = WAIT[k]; if (!w) { return; } delete WAIT[k]; for (var i = 0; i < w.length; i++) { w[i](e, []); } });
  }
  var ACT = { movie: ['get_vod_categories', 'get_vod_streams'], series: ['get_series_categories', 'get_series'], live: ['get_live_categories', 'get_live_streams'] };
  function cats(kind, cb) {
    cached('c' + kind, api(ACT[kind][0]), 30000, function (d) {
      var o = [], i;
      for (i = 0; d && i < d.length; i++) { if (d[i] && !adult(d[i].category_name)) { o.push({ id: String(d[i].category_id), name: cleanName(d[i].category_name) || 'Sin nombre' }); } }
      return o;
    }, cb);
  }
  function toItem(kind, r) {
    if (kind === 'movie') { return { k: 'movie', id: String(r.stream_id), name: cleanName(r.name), img: r.stream_icon || '', ext: r.container_extension || 'mp4', cat: String(r.category_id), rating: r.rating || '', added: +r.added || 0 }; }
    if (kind === 'series') { return { k: 'series', id: String(r.series_id), name: cleanName(r.name), img: r.cover || '', cat: String(r.category_id), rating: r.rating || '', plot: r.plot || '', year: String(r.releaseDate || r.release_date || '').slice(0, 4), added: +r.last_modified || 0 }; }
    return { k: 'live', id: String(r.stream_id), name: cleanName(r.name), img: r.stream_icon || '', cat: String(r.category_id), num: r.num || 0 };
  }
  /* lista de una categoría (catId vacío = todo, solo para buscar) */
  function items(kind, catId, cb) {
    var key = 'i' + kind + '|' + (catId || '*');
    cats(kind, function (e, cl) {
      var okCats = {}, i; for (i = 0; i < cl.length; i++) { okCats[cl[i].id] = 1; }
      cached('i' + kind + '|' + (catId || '*'), api(ACT[kind][1], catId ? '&category_id=' + encodeURIComponent(catId) : ''), catId ? 45000 : 90000, function (d) {
        var o = [], r;
        for (var j = 0; d && j < d.length; j++) {
          r = d[j]; if (!r || adult(r.name)) { continue; }
          if (!catId && cl.length && !okCats[String(r.category_id)]) { continue; }   /* sin categorías de adultos */
          o.push(toItem(kind, r));
        }
        return o;
      }, cb);
    });
    return key;
  }
  var INFO = {};
  function vodInfo(it, cb) {
    var k = 'v' + it.id; if (INFO[k]) { cb(INFO[k]); return; }
    httpJson(api('get_vod_info', '&vod_id=' + it.id), 20000, function (d) {
      var i = (d && d.info) || {}, m = (d && d.movie_data) || {};
      var r = { plot: i.plot || i.description || '', year: String(i.releasedate || i.release_date || '').slice(0, 4), genre: i.genre || '',
        dur: i.duration || '', cast: i.cast || i.actors || '', director: i.director || '', rating: i.rating || it.rating || '',
        back: (i.backdrop_path && i.backdrop_path[0]) || '', poster: i.movie_image || i.cover_big || '', ext: m.container_extension || it.ext,
        subs: extSubs(i.subtitles || i.subtitle || m.subtitles) };
      INFO[k] = r; cb(r);
    }, function () { cb({ plot: '', back: '', poster: '' }); });
  }
  /* subtítulos externos que algunas listas dan junto a la película (.srt / .vtt) */
  function extSubs(x) {
    var o = [], i, s;
    if (!x) { return o; }
    if (typeof x === 'string') { x = [x]; }
    for (i = 0; i < x.length && i < 8; i++) {
      s = x[i];
      if (typeof s === 'string') { if (/^https?:\/\/.+\.(srt|vtt)(\?|$)/i.test(s)) { o.push({ url: s, lang: '' }); } }
      else if (s && (s.url || s.file || s.src)) { o.push({ url: s.url || s.file || s.src, lang: s.language || s.lang || s.label || '' }); }
    }
    return o;
  }
  function seriesInfo(it, cb) {
    var k = 's' + it.id; if (INFO[k]) { cb(INFO[k]); return; }
    httpJson(api('get_series_info', '&series_id=' + it.id), 25000, function (d) {
      var i = (d && d.info) || {}, eps = (d && d.episodes) || {}, seasons = [], s, list, j, e, n;
      for (s in eps) {
        if (!eps.hasOwnProperty(s)) { continue; }
        list = [];
        for (j = 0; j < eps[s].length; j++) {
          e = eps[s][j]; n = +e.episode_num || j + 1;
          list.push({ k: 'ep', id: String(e.id), ext: e.container_extension || 'mp4', season: +s || 0, num: n,
            name: cleanName(e.title) || ('Episodio ' + n), plot: (e.info && e.info.plot) || '', img: (e.info && (e.info.movie_image || e.info.cover_big)) || '',
            dur: (e.info && e.info.duration) || '', sid: it.id, sname: it.name, simg: it.img });
        }
        list.sort(function (a, b) { return a.num - b.num; });
        seasons.push({ n: +s || 0, eps: list });
      }
      seasons.sort(function (a, b) { return a.n - b.n; });
      var r = { plot: i.plot || it.plot || '', year: String(i.releaseDate || i.release_date || it.year || '').slice(0, 4), genre: i.genre || '',
        cast: i.cast || '', director: i.director || '', rating: i.rating || it.rating || '', back: (i.backdrop_path && i.backdrop_path[0]) || '',
        poster: i.cover || it.img, seasons: seasons };
      INFO[k] = r; cb(r);
    }, function () { cb({ plot: '', seasons: [], back: '', poster: it.img }); });
  }
  /* enlace directo del video, como lo usan las apps IPTV comunes */
  function cred() { return encodeURIComponent(acct.user) + '/' + encodeURIComponent(acct.pass) + '/'; }
  function vodUrl(it) { return acct.host + (it.k === 'ep' ? '/series/' : '/movie/') + cred() + it.id + '.' + (it.ext || 'mp4'); }
  function liveFormats() {
    var f = (uinfo && uinfo.allowed_output_formats) || [], o = [], i;
    for (i = 0; i < f.length; i++) { if (f[i] === 'm3u8' || f[i] === 'ts') { o.push(f[i]); } }
    if (!o.length) { o = ['m3u8', 'ts']; }
    if (o.length === 1) { o.push(o[0] === 'm3u8' ? 'ts' : 'm3u8'); }
    var pref = store.get('v4_livefmt_' + SRC, '') || store.get('v4_liveauto_' + SRC, '');
    if (pref && o[0] !== pref && o.indexOf(pref) > 0) { o = [pref, o[0] === pref ? o[1] : o[0]]; }
    return o;
  }
  function liveUrl(ch, fmt) { return acct.host + '/live/' + cred() + ch.id + '.' + fmt; }

  /* ---------- lo visto y Mi lista (cada lista guarda lo suyo) ---------- */
  function hKey(it) { return (it.k === 'ep' ? 'e' : 'm') + it.id; }
  function hist() { return store.get('v4_h_' + SRC, []); }
  function histPos(it) { var h = hist(), k = hKey(it); for (var i = 0; i < h.length; i++) { if (h[i].key === k) { return h[i]; } } return null; }
  function histSave(it, pos, dur) {
    if (!it || it.k === 'live' || !(dur > 60)) { return; }
    var h = hist(), k = hKey(it), o = [], i, done = pos > dur - Math.min(240, dur * 0.06);
    for (i = 0; i < h.length; i++) { if (h[i].key !== k && !(it.k === 'ep' && h[i].it.k === 'ep' && h[i].it.sid === it.sid)) { o.push(h[i]); } }
    var slim = { k: it.k, id: it.id, name: it.name, img: it.img, ext: it.ext, season: it.season, num: it.num, sid: it.sid, sname: it.sname, simg: it.simg };
    o.unshift({ key: k, it: slim, pos: done ? 0 : Math.floor(pos), dur: Math.floor(dur), done: done, at: now() });
    store.set('v4_h_' + SRC, o.slice(0, 40));
  }
  function favs() { return store.get('v4_f_' + SRC, []); }
  function isFav(it) { var f = favs(); for (var i = 0; i < f.length; i++) { if (f[i].k === it.k && f[i].id === it.id) { return true; } } return false; }
  function favToggle(it) {
    var f = favs(), o = [], had = false;
    for (var i = 0; i < f.length; i++) { if (f[i].k === it.k && f[i].id === it.id) { had = true; } else { o.push(f[i]); } }
    if (!had) { o.unshift({ k: it.k, id: it.id, name: it.name, img: it.img, ext: it.ext, cat: it.cat }); }
    store.set('v4_f_' + SRC, o.slice(0, 200)); return !had;
  }

  /* ================= nombres de los subtítulos que trae el archivo =================
     Algunas TVs (como la UH6350) no informan los subtítulos del video. Antes de reproducir
     (en la ficha, cuando no hay ningún video abierto) se leen las primeras partes del archivo
     con pedidos "Range" y se sacan las pistas de subtítulos del encabezado MKV o MP4.
     Se guarda el resultado para no volver a pedirlo. */
  var SPROBE = {}, PGEN = 0, RG = [];
  /* corta las lecturas de subtítulos de la ficha que ya no hacen falta */
  function subsAbort() { PGEN++; while (RG.length) { try { RG.pop().abort(); } catch (e) {} } }
  function rangeGet(url, from, len, cb) {
    var x = new XMLHttpRequest(), done = false, tm;
    RG.push(x); if (RG.length > 8) { RG.shift(); }
    function end(txt, total) { if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e) {} cb(txt, total); }
    tm = setTimeout(function () { end(x.readyState >= 3 ? x.responseText : null, 0); }, 15000);
    try {
      x.open('GET', url, true);
      x.setRequestHeader('Range', 'bytes=' + from + '-' + (from + len - 1));
      x.overrideMimeType('text/plain; charset=x-user-defined');
      x.onreadystatechange = function () {
        if (x.readyState >= 3 && x.status && x.status !== 200 && x.status !== 206) { end(null, 0); return; }
        var t = x.readyState >= 3 ? x.responseText : '';
        var total = 0, cr = x.readyState >= 2 ? (x.getResponseHeader('Content-Range') || '') : '', m = /\/(\d+)/.exec(cr);
        if (m) { total = +m[1]; }
        if (t && t.length >= len) { end(t.substr(0, len), total); return; }   /* si el servidor ignora Range, se corta aquí */
        if (x.readyState === 4) { end(t || null, total); }
      };
      x.send(null);
    } catch (e) { end(null, 0); }
  }
  function B(s, i) { return s.charCodeAt(i) & 255; }
  /* los bytes llegan como letras "x-user-defined" (0xF7xx): se pasan a bytes reales antes de leer texto UTF-8 */
  function bytes(s) { var o = ''; for (var i = 0; i < s.length; i++) { o += String.fromCharCode(s.charCodeAt(i) & 255); } return o; }
  function utf8(s) { s = bytes(s); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } }
  function u32(s, i) { return ((B(s, i) << 24) >>> 0) + (B(s, i + 1) << 16) + (B(s, i + 2) << 8) + B(s, i + 3); }
  /* --- Matroska / MKV --- */
  function ebmlVint(s, i, isId) {
    var b = B(s, i), n = 1, m = 128;
    while (n <= 8 && !(b & m)) { n++; m >>= 1; }
    if (n > 8) { return null; }
    var v = isId ? b : (b & (m - 1)), allOnes = (b & (m - 1)) === m - 1;
    for (var k = 1; k < n; k++) { v = v * 256 + B(s, i + k); if (B(s, i + k) !== 255) { allOnes = false; } }
    return { v: v, n: n, unknown: !isId && allOnes };
  }
  function ebmlEach(s, from, to, fn) {
    var i = from;
    while (i < to && i < s.length - 2) {
      var id = ebmlVint(s, i, true); if (!id) { return; }
      var sz = ebmlVint(s, i + id.n, false); if (!sz) { return; }
      var start = i + id.n + sz.n, size = sz.unknown ? (to - start) : sz.v;
      if (fn(id.v, start, size) === false) { return; }
      if (sz.unknown) { i = start; } else { i = start + size; }
    }
  }
  function ebmlStr(s, a, n) { return bytes(s.substr(a, n)).replace(/\0+$/, ''); }
  function ebmlUint(s, a, n) { var v = 0; for (var k = 0; k < n; k++) { v = v * 256 + B(s, a + k); } return v; }
  function mkvTracks(s, a, n, meta) {
    var out = [];
    ebmlEach(s, a, Math.min(s.length, a + n), function (id, st, sz) {
      if (id !== 0xAE) { return; }
      var t = { type: 0, num: 0, lang: '', name: '', forced: false, codec: '', comp: null, def: 1 };
      ebmlEach(s, st, st + sz, function (id2, s2, z2) {
        if (id2 === 0x83) { t.type = ebmlUint(s, s2, z2); }
        else if (id2 === 0xD7) { t.num = ebmlUint(s, s2, z2); }
        else if (id2 === 0x86) { t.codec = ebmlStr(s, s2, z2); }
        else if (id2 === 0x22B59C) { t.lang = t.lang || ebmlStr(s, s2, z2); }
        else if (id2 === 0x22B59D) { t.lang = ebmlStr(s, s2, z2); }
        else if (id2 === 0x536E) { t.name = utf8(s.substr(s2, z2)).replace(/\0+$/, ''); }
        else if (id2 === 0x55AA) { t.forced = ebmlUint(s, s2, z2) === 1; }
        else if (id2 === 0x88) { t.def = ebmlUint(s, s2, z2); }   /* FlagDefault */
        else if (id2 === 0x6D80) {   /* ContentEncodings: compresión zlib (0) o de cabecera (3) */
          ebmlEach(s, s2, s2 + z2, function (id3, s3, z3) {
            if (id3 !== 0x6240) { return; }
            ebmlEach(s, s3, s3 + z3, function (id4, s4, z4) {
              if (id4 !== 0x5034) { return; }
              t.comp = { algo: 0, set: '' };
              ebmlEach(s, s4, s4 + z4, function (id5, s5, z5) { if (id5 === 0x4254) { t.comp.algo = ebmlUint(s, s5, z5); } if (id5 === 0x4255) { t.comp.set = bytes(s.substr(s5, z5)); } });
            });
          });
        }
      });
      if (t.type === 17) { out.push({ lang: t.lang || 'eng', name: t.name, forced: t.forced, codec: t.codec, fmt: 'mkv', num: t.num, comp: t.comp }); }
      if (meta && t.type === 1 && !meta.v) { meta.v = t.codec; }   /* códec de video (V_MPEGH/ISO/HEVC = H.265) */
      if (meta && t.type === 2) { meta.a = (meta.a ? meta.a + ',' : '') + t.codec; }
      /* pistas de audio reales (idioma y nombre), en el orden del archivo */
      if (t.type === 2) { out.al = out.al || []; out.al.push({ lang: t.lang || 'eng', name: t.name, def: t.def ? 1 : 0 }); }
    });
    return out;
  }
  /* cabecera del MKV: dónde empieza el segmento, escala de tiempo, dónde están Tracks, Cues y el primer Cluster */
  function mkvProbe(url, s, cb) {
    var mk = { seg: -1, ts: 1000000, cues: -1, c1: -1 }, tracks = null, tracksPos = -1;
    ebmlEach(s, 0, s.length, function (id, st, sz) {
      if (id !== 0x18538067) { return; }
      mk.seg = st;
      ebmlEach(s, st, s.length, function (id2, s2, z2) {
        if (id2 === 0x1654AE6B) { tracks = mkvTracks(s, s2, z2, mk); }
        else if (id2 === 0x1549A966) { ebmlEach(s, s2, s2 + z2, function (id3, s3, z3) { if (id3 === 0x2AD7B1) { mk.ts = ebmlUint(s, s3, z3) || 1000000; } }); }
        else if (id2 === 0x114D9B74) {
          ebmlEach(s, s2, s2 + z2, function (id3, s3, z3) {
            if (id3 !== 0x4DBB) { return; }
            var sid = 0, pos = -1;
            ebmlEach(s, s3, s3 + z3, function (id4, s4, z4) { if (id4 === 0x53AB) { sid = ebmlUint(s, s4, z4); } if (id4 === 0x53AC) { pos = ebmlUint(s, s4, z4); } });
            if (sid === 0x1654AE6B) { tracksPos = pos; }
            if (sid === 0x1C53BB6B) { mk.cues = pos; }
          });
        }
        else if (id2 === 0x1C53BB6B && mk.cues < 0) { mk.cues = s2 - mk.seg - 1; }   /* Cues al principio (raro) */
        if (id2 === 0x1F43B675) { mk.c1 = s2 - mk.seg; return false; }
      });
      return false;
    });
    function done(r) { if (r) { r.mk = mk; } cb(r); }
    if (tracks) { done(tracks); return; }
    if (mk.seg >= 0 && tracksPos >= 0) {
      rangeGet(url, mk.seg + tracksPos, 262144, function (t) {
        var r = null;
        if (t) { ebmlEach(t, 0, t.length, function (id, st, sz) { if (id === 0x1654AE6B) { r = mkvTracks(t, st, sz, mk); } return false; }); }
        done(r);
      });
      return;
    }
    cb(null);
  }
  /* --- MP4 --- */
  function mp4Boxes(s, a, end, fn) {
    var i = a;
    while (i + 8 <= end && i + 8 <= s.length) {
      var sz = u32(s, i), ty = bytes(s.substr(i + 4, 4)), hd = 8;
      if (sz === 1) { sz = u32(s, i + 8) * 4294967296 + u32(s, i + 12); hd = 16; } else if (sz === 0) { sz = end - i; }
      if (sz < hd) { return; }
      if (fn(ty, i + hd, sz - hd, i, sz) === false) { return; }
      i += sz;
    }
  }
  /* además del idioma, de cada pista de subtítulos se guarda dónde está y cuándo va cada línea
     (tablas stts, stsc, stsz, stco del MP4): así la app puede bajar solo esos textos */
  function mp4Tracks(s, a, n, withTables) {
    var out = [];
    mp4Boxes(s, a, a + n, function (ty, st, sz) {
      if (ty !== 'trak') { return; }
      var h = '', lang = '', ts = 1000, codec = '', T = {};
      mp4Boxes(s, st, st + sz, function (t2, s2, z2) {
        if (t2 !== 'mdia') { return; }
        mp4Boxes(s, s2, s2 + z2, function (t3, s3, z3) {
          if (t3 === 'hdlr') { h = bytes(s.substr(s3 + 8, 4)); }
          if (t3 === 'mdhd') {
            var v = B(s, s3), off = s3 + (v === 1 ? 32 : 20), L = (B(s, off) << 8) | B(s, off + 1);
            ts = u32(s, s3 + (v === 1 ? 20 : 12)) || 1000;
            lang = String.fromCharCode(((L >> 10) & 31) + 96, ((L >> 5) & 31) + 96, (L & 31) + 96);
            if (esWebOS2 && !/^[a-z]{3}$/.test(lang)) { lang = 'und'; }   /* webOS 2: idioma vacío en el archivo: no se muestran signos raros */
          }
          if (t3 === 'minf') {
            mp4Boxes(s, s3, s3 + z3, function (t4, s4, z4) {
              if (t4 !== 'stbl') { return; }
              mp4Boxes(s, s4, s4 + z4, function (t5, s5) { T[t5] = s5; if (t5 === 'stsd') { codec = bytes(s.substr(s5 + 12, 4)); } });
            });
          }
        });
      });
      if (h === 'soun') { out.al = out.al || []; out.al.push({ lang: lang && lang !== 'und' ? lang : '', name: '', def: out.al.length ? 0 : 1 }); return; }
      if (h !== 'sbtl' && h !== 'subt' && h !== 'text') { return; }
      var tr = { lang: lang && lang !== 'und' ? lang : (esWebOS2 ? '' : 'eng'), name: '', forced: false, codec: codec, fmt: 'mp4' };
      if (withTables) { try { tr.samples = mp4Samples(s, T, ts); } catch (e) { tr.samples = null; } }
      out.push(tr);
    });
    return out;
  }
  function mp4Samples(s, T, ts) {
    if (T.stsz == null || T.stsc == null || (T.stco == null && T.co64 == null) || T.stts == null) { return null; }
    var i, j, n = u32(s, T.stsz + 8), fixed = u32(s, T.stsz + 4), sizes = [], offs = [], times = [], durs = [];
    for (i = 0; i < n; i++) { sizes.push(fixed || u32(s, T.stsz + 12 + i * 4)); }
    var chunks = [], cn;
    if (T.stco != null) { cn = u32(s, T.stco + 4); for (i = 0; i < cn; i++) { chunks.push(u32(s, T.stco + 8 + i * 4)); } }
    else { cn = u32(s, T.co64 + 4); for (i = 0; i < cn; i++) { chunks.push(u32(s, T.co64 + 8 + i * 8) * 4294967296 + u32(s, T.co64 + 12 + i * 8)); } }
    var sc = u32(s, T.stsc + 4), runs = [];
    for (i = 0; i < sc; i++) { runs.push([u32(s, T.stsc + 8 + i * 12), u32(s, T.stsc + 12 + i * 12)]); }
    var k = 0;
    for (i = 0; i < runs.length && k < n; i++) {
      var last = i + 1 < runs.length ? runs[i + 1][0] - 1 : chunks.length;
      for (var c = runs[i][0]; c <= last && k < n; c++) {
        var o = chunks[c - 1];
        for (j = 0; j < runs[i][1] && k < n; j++) { offs.push(o); o += sizes[k]; k++; }
      }
    }
    var en = u32(s, T.stts + 4), t = 0;
    for (i = 0; i < en; i++) { var cnt = u32(s, T.stts + 8 + i * 8), d = u32(s, T.stts + 12 + i * 8); for (j = 0; j < cnt; j++) { times.push(t / ts); durs.push(d / ts); t += d; } }
    var out = [];
    for (i = 0; i < n && i < offs.length && i < times.length; i++) { if (sizes[i] > 2) { out.push({ o: offs[i], s: sizes[i], t: times[i], d: durs[i] }); } }
    return out;
  }
  function mp4Probe(url, s, total, cb) {
    var moov = null, next = -1;
    mp4Boxes(s, 0, 1e15, function (ty, st, sz, at, full) {
      if (ty === 'moov') { moov = [st, sz]; return false; }
      next = at + full;
    });
    if (moov && moov[0] + moov[1] <= s.length) { cb(mp4Tracks(s, moov[0], moov[1], true)); return; }
    if (moov) { rangeGet(url, moov[0] - 8, Math.min(moov[1] + 8, 16777216), function (t) { cb(t ? mp4Tracks(t, 8, t.length - 8, true) : null); }); return; }
    if (next > 0 && (!total || next < total)) {
      /* el índice (moov) va al final: se pide solo esa parte */
      rangeGet(url, next, 16, function (h) {
        if (!h || h.length < 8 || h.substr(4, 4) !== 'moov') { cb(null); return; }
        var sz = u32(h, 0);
        rangeGet(url, next, Math.min(sz, 16777216), function (t) { cb(t ? mp4Tracks(t, 8, t.length - 8, true) : null); });
      });
      return;
    }
    cb(null);
  }
  /* devuelve [{lang, name, forced}] o null si no se pudo saber */
  function subsProbe(it, cb) {
    if (!it || (it.k !== 'movie' && it.k !== 'ep')) { cb(null); return; }
    var k = 'v4_sp_' + SRC + '_' + hKey(it);
    if (SPROBE[k] !== undefined) { cb(SPROBE[k]); return; }
    var saved = store.get(k, undefined);
    if (saved !== undefined) { SPROBE[k] = saved; cb(saved); return; }
    var url = vodUrl(it), gen = PGEN;
    rangeGet(url, 0, 1048576, function (s, total) {
      function fin(r) {
        if (gen !== PGEN) { cb(null); return; }   /* cancelado: no se guarda nada */
        var slim = null, i;
        if (r) { slim = []; for (i = 0; i < r.length; i++) { slim.push({ lang: r[i].lang, name: r[i].name, forced: r[i].forced, codec: r[i].codec || '', fmt: r[i].fmt || '', num: r[i].num || 0, comp: r[i].comp || null }); if (r[i].samples) { SPTAB[k + '#' + i] = r[i].samples; } } }
        if (r && r.mk) { r.mk.total = total || 0; store.set(k + '_mk', r.mk); }
        if (r) { store.set(k + '_al', r.al || []); }   /* idiomas de audio reales leídos del archivo (si la lectura falló, se reintenta otra vez) */
        SPROBE[k] = slim; if (slim) { store.set(k, slim); } cb(slim);
      }
      if (!s || s.length < 16) { fin(null); return; }
      if (u32(s, 0) === 0x1A45DFA3) { mkvProbe(url, s, fin); return; }
      if (s.substr(4, 4) === 'ftyp' || s.substr(4, 4) === 'moov') { mp4Probe(url, s, total, fin); return; }
      fin(null);
    });
  }
  /* antes de abrir el video: si todavía no se leyeron sus subtítulos, se leen (máximo 3 s) */
  function withSubs(it, fn) {
    if (esWebOS2) { fn(); return; }   /* webOS 2: el video arranca ya; los subtítulos del archivo se leen al abrir el menú */
    var k = 'v4_sp_' + SRC + '_' + hKey(it), done = false;
    if (!it || (it.k !== 'movie' && it.k !== 'ep') || SPROBE[k] !== undefined || store.get(k, undefined) !== undefined) { fn(); return; }
    var go = function () { if (!done) { done = true; fn(); } };
    setTimeout(go, 3000); subsProbe(it, go);
  }
  /* posiciones de las líneas de una pista MP4 (si se borraron de la memoria, se vuelven a leer) */
  var SPTAB = {};
  function subsTable(it, idx, cb) {
    var k = 'v4_sp_' + SRC + '_' + hKey(it);
    if (SPTAB[k + '#' + idx]) { cb(SPTAB[k + '#' + idx]); return; }
    delete SPROBE[k]; store.del(k);
    subsProbe(it, function () { cb(SPTAB[k + '#' + idx] || null); });
  }
  /* baja el texto de una línea de subtítulo MP4 (tx3g o WebVTT en MP4) */
  function subsSample(it, smp, cb) {
    rangeGet(vodUrl(it), smp.o, smp.s, function (t) {
      if (!t || t.length < 2) { cb(null); return; }
      var txt = '';
      if (t.substr(4, 4) === 'vttc' || t.substr(4, 4) === 'vtte') {
        mp4Boxes(t, 0, t.length, function (ty, st, sz) { if (ty === 'vttc') { mp4Boxes(t, st, st + sz, function (t2, s2, z2) { if (t2 === 'payl') { txt = t.substr(s2, z2); } }); } });
      } else { var L = (B(t, 0) << 8) | B(t, 1); txt = t.substr(2, L); }
      txt = utf8(txt);
      cb(txt.replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').replace(/^\s+|\s+$/g, ''));
    });
  }
  /* idiomas de audio leídos de la cabecera: [{lang, name, def}], [] si no se encontró ninguno, undefined si todavía no se leyó */
  function audKnown(it) { return store.get('v4_sp_' + SRC + '_' + hKey(it) + '_al', undefined); }
  function subsKnown(it) { var k = 'v4_sp_' + SRC + '_' + hKey(it); return SPROBE[k] !== undefined ? SPROBE[k] : store.get(k, null); }


  /* ================= subtítulos de texto dentro de un MKV (S_TEXT/UTF8, ASS, SSA, WEBVTT) =================
     La TV no los expone (textTracks vacío) y bloquea setSubtitleEnable, así que la app los lee del archivo:
     1) con el índice Cues del MKV (mkvmerge y ffmpeg indexan cada subtítulo): se baja solo cada bloque de texto;
     2) si el archivo no indexa los subtítulos: se lee por trozos de 1 MB desde cerca del minuto actual y se
        guardan solo los bloques de la pista elegida (más pesado, pero funciona). */
  function mkvTextCodec(c) { return /^S_TEXT\/(UTF8|ASS|SSA|WEBVTT|ASCII)$/i.test(c || '') || c === 'S_TEXT' || !c; }
  /* zlib (mkvmerge antiguo comprime los subtítulos): inflado mínimo según RFC 1950/1951 */
  var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258],
    LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0],
    DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577],
    DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13],
    CLO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function inflate(src) {
    var out = [], pos = 0, bb = 0, bc = 0, i;
    function bit() { if (!bc) { if (pos >= src.length) { throw new Error('fin'); } bb = src[pos++]; bc = 8; } var b = bb & 1; bb >>>= 1; bc--; return b; }
    function bits(n) { var v = 0; for (var k = 0; k < n; k++) { v |= bit() << k; } return v; }
    function huff(len, n) {
      var cnt = [], off = [], sym = [], k;
      for (k = 0; k < 16; k++) { cnt[k] = 0; }
      for (k = 0; k < n; k++) { cnt[len[k]]++; }
      cnt[0] = 0; off[1] = 0;
      for (k = 1; k < 15; k++) { off[k + 1] = off[k] + cnt[k]; }
      for (k = 0; k < n; k++) { if (len[k]) { sym[off[len[k]]++] = k; } }
      return { c: cnt, s: sym };
    }
    function dec(h) {
      var code = 0, first = 0, idx = 0;
      for (var l = 1; l < 16; l++) { code |= bit(); var c = h.c[l]; if (code - c < first) { return h.s[idx + (code - first)]; } idx += c; first = (first + c) << 1; code <<= 1; }
      throw new Error('código');
    }
    var last, type, lit, dist, L;
    do {
      last = bit(); type = bits(2);
      if (type === 0) {
        bc = 0; var n = src[pos] | (src[pos + 1] << 8); pos += 4;
        for (i = 0; i < n; i++) { out.push(src[pos++]); }
        continue;
      }
      if (type === 1) {
        L = []; for (i = 0; i < 288; i++) { L[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; }
        lit = huff(L, 288); L = []; for (i = 0; i < 30; i++) { L[i] = 5; } dist = huff(L, 30);
      } else if (type === 2) {
        var hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = [];
        for (i = 0; i < 19; i++) { cl[i] = 0; }
        for (i = 0; i < hc; i++) { cl[CLO[i]] = bits(3); }
        var ch = huff(cl, 19); L = [];
        while (L.length < hl + hd) {
          var sy = dec(ch);
          if (sy < 16) { L.push(sy); }
          else if (sy === 16) { var pv = L[L.length - 1], r = 3 + bits(2); while (r--) { L.push(pv); } }
          else { var z = sy === 17 ? 3 + bits(3) : 11 + bits(7); while (z--) { L.push(0); } }
        }
        lit = huff(L.slice(0, hl), hl); dist = huff(L.slice(hl), hd);
      } else { throw new Error('tipo'); }
      for (;;) {
        var c = dec(lit);
        if (c < 256) { out.push(c); continue; }
        if (c === 256) { break; }
        c -= 257;
        var len = LB[c] + bits(LX[c]), dc = dec(dist), d = DB[dc] + bits(DX[dc]), from = out.length - d;
        for (i = 0; i < len; i++) { out.push(out[from + i]); }
      }
    } while (!last);
    return out;
  }
  function unzlib(str) {
    var a = []; for (var i = 0; i < str.length; i++) { a.push(str.charCodeAt(i) & 255); }
    if ((a[0] & 15) === 8 && ((a[0] << 8) | a[1]) % 31 === 0) { a = a.slice(2); }   /* cabecera zlib */
    var o = inflate(a), t = '';
    for (i = 0; i < o.length; i++) { t += String.fromCharCode(o[i]); }
    return t;
  }
  /* texto visible de un bloque de subtítulo */
  function mkvSubText(trk, raw) {
    var p = bytes(raw), c = trk.codec || '';
    if (trk.comp) {
      if (trk.comp.algo === 3) { p = (trk.comp.set || '') + p; }
      else if (trk.comp.algo === 0) { try { p = unzlib(p); } catch (e) { return ''; } }
      else { return ''; }
    }
    var t; try { t = decodeURIComponent(escape(p)); } catch (e2) { t = p; }
    if (/ASS|SSA/i.test(c)) {   /* ReadOrder, Layer, Style, Name, MarginL, MarginR, MarginV, Effect, Text */
      var parts = t.split(','); if (parts.length >= 9) { t = parts.slice(8).join(','); }
      t = t.replace(/\{[^}]*\}/g, '').replace(/\\[Nn]/g, '\n').replace(/\\h/g, ' ');
    } else {
      t = t.replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, '');
    }
    return t.replace(/\r/g, '').replace(/^\s+|\s+$/g, '');
  }
  /* un SimpleBlock (0xA3) o BlockGroup (0xA0) ya leído: pista, tiempo relativo al cluster, duración y texto crudo */
  function mkvBlockAt(s, i) {
    var id = ebmlVint(s, i, true); if (!id) { return null; }
    var sz = ebmlVint(s, i + id.n, false); if (!sz) { return null; }
    var st = i + id.n + sz.n, end = st + sz.v, blk = -1, bz = 0, dur = -1;
    if (end > s.length) { return { need: end - i }; }
    if (id.v === 0xA3) { blk = st; bz = sz.v; }
    else if (id.v === 0xA0) {
      ebmlEach(s, st, end, function (id2, s2, z2) { if (id2 === 0xA1) { blk = s2; bz = z2; } if (id2 === 0x9B) { dur = ebmlUint(s, s2, z2); } });
    } else { return { other: true, end: end - i }; }
    if (blk < 0) { return { other: true, end: end - i }; }
    var tn = ebmlVint(s, blk, false); if (!tn) { return null; }
    var rel = (B(s, blk + tn.n) << 8) | B(s, blk + tn.n + 1); if (rel > 32767) { rel -= 65536; }
    var data = blk + tn.n + 3;
    return { track: tn.v, rel: rel, dur: dur, raw: s.substr(data, blk + bz - data), end: end - i };
  }
  /* datos del MKV (se vuelven a leer si el sondeo guardado es de una versión anterior) */
  function mkvMeta(it, cb) {
    var k = 'v4_sp_' + SRC + '_' + hKey(it), mk = store.get(k + '_mk', null), sl = subsKnown(it);
    if (mk && sl && sl.length && sl[0].num) { cb(mk, sl); return; }
    delete SPROBE[k]; store.del(k);
    subsProbe(it, function (r) { cb(store.get(k + '_mk', null), r); });
  }
  /* índice Cues: tiempos y posiciones de cada subtítulo (y de cada cluster, para la lectura por trozos) */
  var MKIDX = {};
  function mkvIndex(it, cb) {
    var k = 'v4_sp_' + SRC + '_' + hKey(it);
    if (MKIDX[k]) { cb(MKIDX[k]); return; }
    mkvMeta(it, function (mk, sl) {
      if (!mk || mk.seg < 0) { cb(null); return; }
      var url = vodUrl(it), X = { mk: mk, tracks: sl || [], by: {}, all: [] };
      if (mk.cues < 0 || window.RT_NOCUESALL) { MKIDX[k] = X; cb(X); return; }
      var at = mk.seg + mk.cues;
      rangeGet(url, at, 16, function (h) {
        var id = h && ebmlVint(h, 0, true), sz = id && ebmlVint(h, id.n, false);
        if (!sz || id.v !== 0x1C53BB6B) { MKIDX[k] = X; cb(X); return; }
        var start = at + id.n + sz.n, total = Math.min(sz.v, 8388608), buf = '';
        (function more() {   /* el índice se baja en trozos de 512 KB */
          rangeGet(url, start + buf.length, Math.min(524288, total - buf.length), function (t) {
            if (!t) { done(); return; }
            buf += t;
            if (buf.length < total) { more(); } else { done(); }
          });
        }());
        function done() {
          ebmlEach(buf, 0, buf.length, function (id1, s1, z1) {
            if (id1 !== 0xBB) { return; }
            var tm = -1;
            ebmlEach(buf, s1, s1 + z1, function (id2, s2, z2) {
              if (id2 === 0xB3) { tm = ebmlUint(buf, s2, z2); return; }
              if (id2 !== 0xB7) { return; }
              var e = { tr: 0, cp: -1, rp: -1, d: 0 };
              ebmlEach(buf, s2, s2 + z2, function (id3, s3, z3) {
                var v = ebmlUint(buf, s3, z3);
                if (id3 === 0xF7) { e.tr = v; } else if (id3 === 0xF1) { e.cp = v; } else if (id3 === 0xF0) { e.rp = v; } else if (id3 === 0xB2) { e.d = v; }
              });
              if (e.cp < 0 || tm < 0) { return; }
              var sec = tm * mk.ts / 1e9;
              X.all.push({ t: sec, cp: e.cp });
              if (e.rp >= 0 && !(window.RT_NOSUBCUES && e.tr !== 1)) { (X.by[e.tr] = X.by[e.tr] || []).push({ t: sec, d: e.d * mk.ts / 1e9, cp: e.cp, rp: e.rp }); }
            });
          });
          X.all.sort(function (a, b) { return a.t - b.t; });
          for (var n in X.by) { if (X.by.hasOwnProperty(n)) { X.by[n].sort(function (a, b) { return a.t - b.t; }); } }
          MKIDX[k] = X; cb(X);
        }
      });
    });
  }
  /* baja un subtítulo indicado por el índice (2 lecturas pequeñas: cabecera del cluster, si no se conoce, y el bloque) */
  var MKCH = {};
  function mkvSample(it, X, trk, e, cb) {
    var url = vodUrl(it), base = X.mk.seg + e.cp, ck = url + '#' + e.cp;
    function block(hl) {
      rangeGet(url, base + hl + e.rp, 4096, function (s) {
        if (!s) { cb(null); return; }
        var b = mkvBlockAt(s, 0);
        if (b && b.need && b.need <= 262144) { rangeGet(url, base + hl + e.rp, b.need, function (s2) { var b2 = s2 && mkvBlockAt(s2, 0); fin(b2); }); return; }
        fin(b);
      });
    }
    function fin(b) {
      if (!b || b.need || b.other || b.track !== trk.num) { cb(''); return; }
      cb({ text: mkvSubText(trk, b.raw), d: b.dur > 0 ? b.dur * X.mk.ts / 1e9 : 0 });
    }
    if (MKCH[ck] != null) { block(MKCH[ck]); return; }
    rangeGet(url, base, 16, function (h) {
      var id = h && ebmlVint(h, 0, true), sz = id && ebmlVint(h, id.n, false);
      if (!sz || id.v !== 0x1F43B675) { cb(null); return; }
      MKCH[ck] = id.n + sz.n; block(MKCH[ck]);
    });
  }
  /* lectura por trozos cuando el archivo no indexa sus subtítulos: avanza hasta ~25 s por delante del video */
  function mkvScanner(it, X, trk, onCue, durFn) {
    var url = vodUrl(it), S = { pos: -1, tc: 0, upto: -1, busy: false, stop: false, fails: 0 };
    function startAt(t) {
      var p = X.mk.c1, i, dur = durFn ? durFn() : 0, first = X.mk.seg + X.mk.c1;
      S.sync = false; S.upto = -1; S.from = t;
      /* webOS 2: la lectura va casi a la misma velocidad que la película; si empieza donde está la imagen siempre llega tarde.
         Se empieza ~12 s más adelante para que cada línea ya esté leída cuando la imagen llegue a ella. */
      if (esWebOS2 && t > 20) { t += 12; }
      if (X.all.length) {
        for (i = 0; i < X.all.length; i++) { if (X.all[i].t <= t - 1) { p = X.all[i].cp; } else { break; } }
        S.pos = p < 0 ? -1 : X.mk.seg + p; return;
      }
      /* sin índice: se calcula la posición por la duración y se busca el siguiente cluster */
      if (t > 20 && dur > 0 && X.mk.total > first) { S.pos = first + Math.floor(Math.max(0, (t - 8) / dur) * (X.mk.total - first)); S.sync = true; S.tries = 0; S.target = t; S.bps = (X.mk.total - first) / dur; }
      else { S.pos = p < 0 ? -1 : first; }
    }
    function step(now) {
      if (S.stop || S.busy || S.pos < 0) { return; }
      if (S.upto > now + 25) { return; }
      S.busy = true;
      /* webOS 2: cada pedido al proveedor tarda ~3 s en arrancar; con trozos de 1 MB la lectura va más lenta que la película
         (los subtítulos nunca alcanzan a la imagen). Si va atrasada se piden trozos de 3 MB y se sigue sin esperar. */
      var big = esWebOS2 && !S.sync && S.upto >= 0 && S.upto < now + 15;
      rangeGet(url, S.pos, big ? 4194304 : 1048576, function (s) {
        S.busy = false;
        if (S.stop) { return; }
        if (esWebOS2) { setTimeout(function () { step(S.now || now); }, 0); }
        if (!s || s.length < 16) { if (++S.fails >= 3) { S.pos = -1; } return; }
        S.fails = 0;
        var i = 0, adv = 0;
        if (S.sync) {
          var j = -1, q, tcv = -1;
          for (q = 0; q < s.length - 16; q++) { if (B(s, q) === 0x1F && B(s, q + 1) === 0x43 && B(s, q + 2) === 0xB6 && B(s, q + 3) === 0x75) { var cz = ebmlVint(s, q + 4, false), e7 = cz ? q + 4 + cz.n : 0;
              if (cz && B(s, e7) === 0xBF && B(s, e7 + 1) === 0x84) { e7 += 6; }   /* CRC-32 que ffmpeg pone al inicio del cluster */
              if (cz && B(s, e7) === 0xE7) { j = q; var tz = ebmlVint(s, e7 + 1, false); if (tz) { tcv = ebmlUint(s, e7 + 1 + tz.n, tz.v); } break; } } }
          if (j < 0) { S.pos += s.length - 16; return; }
          var ct = tcv * X.mk.ts / 1e9;
          if (ct > S.target - 1 && S.tries < 4) { S.tries++; S.pos = Math.max(X.mk.seg + X.mk.c1, S.pos + j - Math.floor((ct - S.target + 10) * S.bps)); return; }
          S.sync = false; i = j;
        }
        while (i < s.length - 12) {
          var id = ebmlVint(s, i, true), sz = id && ebmlVint(s, i + id.n, false);
          if (!sz) {
            /* webOS 2: dato ilegible: en vez de saltar el trozo entero (y caer en medio de la imagen) se busca el siguiente cluster */
            if (esWebOS2) { S.sync = true; S.tries = 4; adv = Math.max(i, 1); i = 0; break; }
            adv = s.length; break;
          }
          var st = i + id.n + sz.n;
          if (id.v === 0x1F43B675) { i = st; continue; }                    /* entrar al cluster */
          if (id.v === 0xE7) {
            if (st + sz.v > s.length) { break; }
            var ntc = ebmlUint(s, st, sz.v), nup = ntc * X.mk.ts / 1e9, dd = durFn ? durFn() : 0;
            /* webOS 2: un tiempo imposible quiere decir que la lectura se desalineó: se vuelve a buscar un cluster de verdad */
            if (esWebOS2 && (sz.v > 8 || !(nup >= 0) || (dd > 0 && nup > dd + 60) || (S.upto >= 0 && Math.abs(nup - S.upto) > 300))) { S.sync = true; S.tries = 4; i = st; break; }
            S.tc = ntc; S.upto = nup; i = st + sz.v; continue;
          }
          if (id.v === 0xA3 || id.v === 0xA0) {
            if (st + sz.v > s.length) {
              /* bloque cortado: si se ve que es de otra pista, se salta sin bajarlo */
              var bs = id.v === 0xA3 ? st : -1;
              if (bs < 0 && st + 8 < s.length) { var g = ebmlVint(s, st, true), gz = g && ebmlVint(s, st + g.n, false); if (g && g.v === 0xA1 && gz) { bs = st + g.n + gz.n; } }
              var tn = bs >= 0 && bs + 8 < s.length ? ebmlVint(s, bs, false) : null;
              if (tn && tn.v !== trk.num) { i = st + sz.v; } 
              break;
            }
            var b = mkvBlockAt(s, i);
            if (b && b.track === trk.num) {
              var t0 = (S.tc + b.rel) * X.mk.ts / 1e9, txt = mkvSubText(trk, b.raw);
              if (txt) { onCue({ start: t0, end: t0 + (b.dur > 0 ? b.dur * X.mk.ts / 1e9 : 4), text: txt }); }
            }
            i = st + sz.v; continue;
          }
          if (id.v === 0x1C53BB6B || id.v === 0x1254C367 || id.v === 0x1043A770 || id.v === 0xEC) {   /* Cues, Tags, Chapters, Void */
            i = sz.unknown ? s.length : st + sz.v; continue;
          }
          i = sz.unknown ? st : st + sz.v;
        }
        if (!i && !adv) { S.pos = -1; S.dead = true; return; }   /* no se pudo avanzar: se deja */
        S.pos += i || adv;
      });
    }
    return { at: function (t) {
      S.now = t;
      /* webOS 2: si la lectura quedó más de 20 s detrás de la imagen, salta a donde va la película */
      var jump = S.from != null && (t < S.from - 1 || (S.upto >= 0 && t > S.upto + (esWebOS2 ? 20 : 60)));
      if (S.from == null || jump || (S.pos < 0 && !S.dead)) { S.dead = false; startAt(t); }
      step(t);
    }, stop: function () { S.stop = true; }, st: S };
  }

  /* ================= pantallas y teclas ================= */
  var SCR = null, PREV = [];
  function showScreen(s, arg) {
    if (SCR && SCR.leave) { SCR.leave(); }
    var all = document.querySelectorAll('.scr');
    for (var i = 0; i < all.length; i++) { cls(all[i], 'on', false); }
    SCR = s; cls(s.el, 'on', true);
    if (s.enter) { s.enter(arg); }
  }
  /* Magic Remote: lo que está bajo la flecha toma el foco, el clic lo activa */
  function pointable(e, onFocus, onOk) { e._pf = onFocus; e._po = onOk; return e; }
  function findUp(e, p) { while (e && e !== document.body) { if (e[p]) { return e; } e = e.parentNode; } return null; }
  var PTR = false;
  function ptr(on) { if (PTR === on) { return; } PTR = on; cls($('app'), 'ptr', on); }

  /* ---------- ventana de opciones ---------- */
  var POP = null;
  function pop(title, sub, opts, conf) {
    conf = conf || {};
    var box = $('pop'); cls(box, 'on', true);
    $('popT').innerHTML = esc(title); $('popS').innerHTML = esc(sub || ''); cls($('popS'), 'hide', !sub);
    var li = $('popLI'); li.innerHTML = '';
    var P = { opts: opts, f: 0, els: [], back: conf.back, keep: conf.keep };
    for (var i = 0; i < opts.length; i++) {
      (function (o, i) {
        var e = el('div', 'po' + (o.hd ? ' hd' : '') + (o.sel ? ' sel' : ''), esc(o.t));
        if (!o.hd) { pointable(e, function () { P.f = i; popPaint(); }, function () { popPick(i); }); }
        li.appendChild(e); P.els.push(e);
      }(opts[i], i));
    }
    var first = conf.f != null ? conf.f : -1;
    if (first < 0) { for (i = 0; i < opts.length; i++) { if (opts[i].sel && !opts[i].hd) { first = i; break; } } }
    if (first < 0) { for (i = 0; i < opts.length; i++) { if (!opts[i].hd) { first = i; break; } } }
    P.f = Math.max(0, first);
    POP = P;
    var maxRows = 9, h = 3.3 * rem();
    $('popL').style.height = (Math.min(opts.length, maxRows) * h) + 'px';
    popPaint();
    /* centrado medido (en webOS 2 el centrado con translate falla) */
    var b = $('popBox'); b.style.marginTop = -Math.round(b.offsetHeight / 2) + 'px';
  }
  function popPaint() {
    var P = POP; if (!P) { return; }
    for (var i = 0; i < P.els.length; i++) { cls(P.els[i], 'f', i === P.f); }
    var h = 3.3 * rem(), vis = 9, top = Math.max(0, Math.min(P.f - 4, P.els.length - vis));
    tf($('popLI'), 0, -top * h);
  }
  function popClose() { POP = null; cls($('pop'), 'on', false); }
  function popPick(i) {
    var P = POP, o = P && P.opts[i]; if (!o || o.hd) { return; }
    if (!P.keep && !o.keep) { popClose(); }
    if (o.ok) { o.ok(); }
  }
  function popKey(k) {
    var P = POP, n = P.opts.length, j;
    if (k === KEY.U || k === KEY.D) {
      j = P.f; do { j += k === KEY.U ? -1 : 1; } while (j >= 0 && j < n && P.opts[j].hd);
      if (j >= 0 && j < n) { P.f = j; popPaint(); }
    } else if (k === KEY.OK) { popPick(P.f); }
    else if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { var b = P.back; popClose(); if (b) { b(); } }
    return true;
  }

  /* ---------- tarjetas ---------- */
  function cardFor(it, wide) {
    var c = el('div', 'cd' + (wide ? ' wide' : ''));
    var im = el('div', 'cdI'); c.appendChild(im);
    c.appendChild(el('div', 'cdN', esc(it.k === 'ep' ? (it.sname || '') + ' T' + it.season + ':E' + it.num : it.name)));
    c._img = small((it.k === 'ep' ? (it.simg || it.img) : it.img) || '');
    c._im = im;
    return c;
  }
  /* ---------- tarjetas recicladas: un número fijo de elementos a los que solo se les cambian los datos ---------- */
  function slotNew(wide) {
    var c = el('div', 'cd' + (wide ? ' wide' : '')), im = el('div', 'cdI'), nm = el('div', 'cdN'), pr = el('div', 'cdP');
    pr.innerHTML = '<i></i>'; pr.style.display = 'none';
    c.appendChild(im); c.appendChild(nm); c.appendChild(pr);
    c._im = im; c._nm = nm; c._pr = pr; c._idx = -1; c._url = null; c._name = null;
    return c;
  }
  /* modo ligero: al mantener la flecha no se decodifican carátulas que pasan de largo */
  var IMGQ = [], IMGT = 0;
  function imgLater(c) {
    IMGQ.push(c); clearTimeout(IMGT);
    IMGT = setTimeout(function () {
      var q = IMGQ; IMGQ = [];
      for (var i = 0; i < q.length; i++) { var e = q[i]; if (e._url && e._idx >= 0 && e._shown !== e._url) { e._shown = e._url; bg(e._im, e._url); cls(e, 'img', true); } }
    }, 180);
  }
  /* webOS 2: anular las carátulas en espera y, al volver del video, recargar las que se cortaron */
  var W2STOPPED = false;
  function imgCancel() { clearTimeout(IMGT); IMGQ = []; }
  function imgReload() {
    var a = document.querySelectorAll('.cdI, .epI, #hero, #detBg, #detPo');
    for (var i = 0; i < a.length; i++) {
      (function (e) { var b = e.style.backgroundImage; if (b && b !== 'none') { e.style.backgroundImage = 'none'; setTimeout(function () { e.style.backgroundImage = b; }, 0); } }(a[i]));
    }
  }
  function slotFill(c, it, prog) {
    var url = small((it.k === 'ep' ? (it.simg || it.img) : it.img) || ''), name = it.k === 'ep' ? (it.sname || '') + ' T' + it.season + ':E' + it.num : it.name;
    if (c._url !== url) {
      c._url = url;
      if (esWebOS2) { c._im.style.backgroundImage = ''; c._shown = ''; cls(c, 'img', false); imgLater(c); }
      else { bg(c._im, url); cls(c, 'img', !!url); }
    }
    if (c._name !== name) { c._name = name; c._nm.innerHTML = esc(name); }
    if (prog && prog.dur > 0 && prog.pos > 0) { c._pr.style.display = 'block'; c._pr.firstChild.style.width = Math.min(100, Math.round(prog.pos * 100 / prog.dur)) + '%'; }
    else if (c._pr.style.display !== 'none') { c._pr.style.display = 'none'; }
  }
  /* muestra los índices [from, to) reusando los elementos que ya existen */
  function Pool(parent, wide, bind) { this.p = parent; this.slots = []; this.wide = wide; this.bind = bind; this.map = {}; }
  Pool.prototype.show = function (from, to, place, fill) {
    var used = {}, free = [], i, s;
    for (i = 0; i < this.slots.length; i++) { s = this.slots[i]; if (s._idx >= from && s._idx < to && !used[s._idx]) { used[s._idx] = s; } else { free.push(s); } }
    for (i = from; i < to; i++) {
      if (used[i]) { continue; }
      s = free.pop();
      if (!s) { s = slotNew(this.wide); this.bind(s); this.p.appendChild(s); this.slots.push(s); }
      s._idx = i; place(s, i); fill(s, i); if (s.style.display === 'none') { s.style.display = ''; } used[i] = s;
    }
    for (i = 0; i < free.length; i++) { free[i]._idx = -1; free[i].style.display = 'none'; cls(free[i], 'f', false); }
    this.map = used; return used;
  };
  Pool.prototype.clear = function () { for (var i = 0; i < this.slots.length; i++) { this.slots[i]._idx = -1; this.slots[i].style.display = 'none'; } this.map = {}; };
  function cardImg(c) { if (c && !c._set) { c._set = true; if (c._img) { bg(c._im, c._img); cls(c, 'img', true); } } }
  function cardProg(c, h) { if (h && h.dur > 0 && h.pos > 0) { var p = el('div', 'cdP'); p.innerHTML = '<i style="width:' + Math.min(100, Math.round(h.pos * 100 / h.dur)) + '%"></i>'; c.appendChild(p); } }

  /* ---------- cuadrícula con solo las filas visibles en pantalla (rápida con miles de títulos) ---------- */
  function Grid(box, onOk, onFocus) {
    var self = this;
    this.box = box; this.inner = el('div', 'gridI'); box.appendChild(this.inner);
    this.list = []; this.f = 0; this.cols = 7; this.onOk = onOk; this.onFocus = onFocus; this.cards = {}; this.active = false;
    this.pool = new Pool(this.inner, false, function (c) {
      pointable(c, function () { self.f = c._idx; self.active = true; self.focusPaint(); if (self.onPtr) { self.onPtr(); } }, function () { self.onOk(self.list[c._idx], c._idx); });
    });
  }
  Grid.prototype.metrics = function () { var r = rem(); this.cw = 10.2 * r; this.rh = 16 * r; this.cols = Math.max(1, Math.floor(((this.box.clientWidth ? this.box.clientWidth - 40 : 0) || 72 * r) / this.cw));   /* sin contar el aire de 20 px por lado */ };
  Grid.prototype.set = function (list) { this.list = list || []; this.f = 0; this.metrics(); this.pool.clear(); this.cards = {}; this.top = -1; this.paint(); };
  Grid.prototype.redraw = function () { this.pool.clear(); this.top = -1; this.paint(); };
  Grid.prototype.paint = function () {
    var r = Math.floor(this.f / this.cols), first = Math.max(0, r - 1), from = Math.max(0, first - 1) * this.cols,
      to = Math.min(this.list.length, (first + 4) * this.cols), self = this, rr = rem();
    if (this.top !== first) {
      this.top = first; tf(this.inner, 0, -first * this.rh);
      this.cards = this.pool.show(from, to, function (c, i) {
        var x = (i % self.cols) * self.cw, y = Math.floor(i / self.cols) * self.rh + 0.8 * rr;
        c.style.left = x + 'px'; c.style.top = y + 'px';
      }, function (c, i) { var it = self.list[i]; slotFill(c, it, it.k !== 'live' && it.k !== 'series' ? histPos(it) : null); });
    }
    this.focusPaint();
  };
  Grid.prototype.focusPaint = function () {
    for (var k in this.cards) { if (this.cards.hasOwnProperty(k)) { cls(this.cards[k], 'f', this.active && +k === this.f); } }
    if (this.onFocus && this.list[this.f]) { this.onFocus(this.list[this.f]); }
  };
  /* devuelve 'up' o 'left' si la flecha sale de la cuadrícula */
  Grid.prototype.key = function (k) {
    var n = this.list.length, c = this.cols, f = this.f;
    if (!n) { return k === KEY.U ? 'up' : k === KEY.L ? 'left' : ''; }
    if (k === KEY.L) { if (f % c === 0) { return 'left'; } f--; }
    else if (k === KEY.R) { if (f % c === c - 1 || f === n - 1) { return ''; } f++; }
    else if (k === KEY.U) { if (f < c) { return 'up'; } f -= c; }
    else if (k === KEY.D) { if (f + c < n) { f += c; } else if (Math.floor(f / c) < Math.floor((n - 1) / c)) { f = n - 1; } else { return ''; } }
    else if (k === KEY.OK) { this.onOk(this.list[f], f); return ''; }
    else { return ''; }
    this.f = f; this.paint(); return '';
  };

  /* ---------- lista vertical con solo las filas visibles (canales, categorías) ---------- */
  function VList(box, rowRem, make, onOk, onFocus) {
    this.box = box; this.inner = el('div', box.className === 'cats' ? 'catsI' : 'chsI'); box.appendChild(this.inner);
    this.rowRem = rowRem; this.make = make; this.onOk = onOk; this.onFocus = onFocus; this.list = []; this.f = 0; this.sel = -1; this.active = false; this.rows = {};
  }
  VList.prototype.set = function (list, f) { this.list = list || []; this.f = Math.max(0, Math.min(f || 0, this.list.length - 1)); for (var k in this.rows) { if (this.rows.hasOwnProperty(k)) { this.rows[k].style.display = 'none'; (this.free || (this.free = [])).push(this.rows[k]); } } this.rows = {}; this.first = -1; this.paint(); };
  VList.prototype.paint = function () {
    var rh = this.rowRem * rem(), vis = Math.max(3, Math.floor((this.box.offsetHeight || 40 * rem()) / rh)), first = Math.max(0, Math.min(this.f - Math.floor(vis / 2), this.list.length - vis)),
      from = Math.max(0, first - 2), to = Math.min(this.list.length, first + vis + 2), k, i, r, self = this;
    if (first !== this.first) {
      this.first = first; tf(this.inner, 0, -first * rh);
      /* filas recicladas: las que salen de pantalla se reusan para las que entran (solo cambia su contenido) */
      var free = this.free || (this.free = []);
      for (k in this.rows) { if (this.rows.hasOwnProperty(k) && (+k < from || +k >= to)) { this.rows[k].style.display = 'none'; free.push(this.rows[k]); delete this.rows[k]; } }
      for (i = from; i < to; i++) {
        if (this.rows[i]) { continue; }
        var src = this.make(this.list[i], i);
        r = free.pop();
        if (!r) {
          r = el('div', ''); r.style.position = 'absolute'; r.style.left = '0'; r.style.right = '0';
          (function (r) { pointable(r, function () { self.f = r._i; self.active = true; self.focusPaint(); if (self.onPtr) { self.onPtr(); } }, function () { self.onOk(self.list[r._i], r._i); }); }(r));
          this.inner.appendChild(r);
        }
        r._i = i; r.className = src.className; r.innerHTML = src.innerHTML; r.style.top = (i * rh) + 'px'; r.style.display = '';
        this.rows[i] = r;
      }
    }
    this.focusPaint();
  };
  VList.prototype.focusPaint = function () {
    for (var k in this.rows) { if (this.rows.hasOwnProperty(k)) { cls(this.rows[k], 'f', this.active && +k === this.f); cls(this.rows[k], 'sel', +k === this.sel); } }
    if (this.onFocus && this.list[this.f]) { this.onFocus(this.list[this.f], this.f); }
  };
  VList.prototype.key = function (k) {
    var n = this.list.length;
    if (k === KEY.U) { if (this.f <= 0) { return 'up'; } this.f--; }
    else if (k === KEY.D) { if (this.f >= n - 1) { return ''; } this.f++; }
    else if (k === KEY.CHU) { this.f = Math.max(0, this.f - 8); }
    else if (k === KEY.CHD) { this.f = Math.min(n - 1, this.f + 8); }
    else if (k === KEY.OK) { if (n) { this.onOk(this.list[this.f], this.f); } return ''; }
    else { return k === KEY.L ? 'left' : k === KEY.R ? 'right' : ''; }
    this.paint(); return '';
  };

  /* ================= menú principal ================= */
  var NAV = [{ id: 'home', t: 'Inicio' }, { id: 'live', t: 'TV en vivo' }, { id: 'movie', t: 'Películas' }, { id: 'series', t: 'Series' },
    { id: 'fav', t: 'Mi lista' }, { id: 'search', t: 'Buscar' }, { id: 'set', t: 'Ajustes' }];
  var MAIN = { el: null, view: 0, zone: 'view', navF: 0, views: {} };
  function mainBuild() {
    MAIN.el = $('main');
    var ni = $('navItems'); ni.innerHTML = '';
    MAIN.navEls = [];
    for (var i = 0; i < NAV.length; i++) {
      (function (i) {
        var e = el('div', 'nv', esc(NAV[i].t));
        pointable(e, function () { MAIN.zone = 'nav'; MAIN.navF = i; navPaint(); }, function () { openView(i); });
        ni.appendChild(e); MAIN.navEls.push(e);
      }(i));
    }
  }
  function navPaint() {
    for (var i = 0; i < MAIN.navEls.length; i++) { cls(MAIN.navEls[i], 'sel', i === MAIN.view); cls(MAIN.navEls[i], 'f', MAIN.zone === 'nav' && i === MAIN.navF); }
    $('navAcct').innerHTML = acct ? esc(acctLabel(acct)) : '';
  }
  function curView() { return VIEWS[NAV[MAIN.view].id]; }
  function openView(i, keepNav) {
    var old = curView(); if (old && old.hide) { old.hide(); }
    MAIN.view = i; MAIN.navF = i;
    var all = document.querySelectorAll('.view');
    for (var j = 0; j < all.length; j++) { cls(all[j], 'on', false); }
    var v = curView(); cls(v.el(), 'on', true);
    if (!v.built) { v.built = true; v.build(); }
    v.show();
    MAIN.zone = keepNav ? 'nav' : 'view';
    if (MAIN.zone === 'view') { v.focusIn(); } else { v.blur(); }
    navPaint();
  }
  function toNav() { MAIN.zone = 'nav'; MAIN.navF = MAIN.view; curView().blur(); navPaint(); }
  MAIN.enter = function () { navPaint(); var v = curView(); if (v.refresh) { v.refresh(); } if (MAIN.zone === 'view') { v.focusIn(true); } };
  MAIN.key = function (k) {
    if (MAIN.zone === 'nav') {
      if (k === KEY.L) { if (MAIN.navF > 0) { MAIN.navF--; } navPaint(); }
      else if (k === KEY.R) { if (MAIN.navF < NAV.length - 1) { MAIN.navF++; } navPaint(); }
      else if (k === KEY.OK || k === KEY.D) { if (MAIN.navF !== MAIN.view) { openView(MAIN.navF); } else { MAIN.zone = 'view'; curView().focusIn(); navPaint(); } }
      else if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { if (MAIN.view !== 0) { openView(0, true); } else { askExit(); } }
      return;
    }
    if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { if (!curView().back || !curView().back()) { toNav(); } return; }
    var r = curView().key(k);
    if (r === 'up') { toNav(); }
  };
  function askExit() {
    pop('¿Salir de YarcoTV?', '', [{ t: 'Salir', ok: appExit }, { t: 'Cancelar' }], { f: 1 });
  }

  /* ---------- Inicio: portada + filas ---------- */
  var HOME = { rows: [], r: -1, cols: [], hb: 0, heroIt: null };
  var VIEWS = {};
  VIEWS.home = {
    el: function () { return $('vHome'); },
    build: function () { homeLoad(); },
    show: function () { homeRefreshPersonal(); },
    refresh: function () { homeRefreshPersonal(); },
    blur: function () { HOME.active = false; homePaint(); },
    focusIn: function () { HOME.active = true; homePaint(); },
    key: function (k) {
      var R = HOME.rows, r = HOME.r;
      if (k === KEY.U) { if (r === -1) { return 'up'; } HOME.r = r - 1; if (HOME.r >= 0 && !R[HOME.r]) { HOME.r = -1; } homePaint(); return ''; }
      if (k === KEY.D) { if (r < R.length - 1) { HOME.r = r + 1; homePaint(); } return ''; }
      if (r === -1) {
        var nb = HOME.heroBtns ? HOME.heroBtns.length : 0;
        if (k === KEY.L) { if (HOME.hb > 0) { HOME.hb--; homePaint(); } }
        else if (k === KEY.R) { if (HOME.hb < nb - 1) { HOME.hb++; homePaint(); } }
        else if (k === KEY.OK && HOME.heroBtns && HOME.heroBtns[HOME.hb]) { HOME.heroBtns[HOME.hb]._po(); }
        return '';
      }
      var row = R[r], c = HOME.cols[r] || 0;
      if (k === KEY.L) { if (c > 0) { HOME.cols[r] = c - 1; homePaint(); } }
      else if (k === KEY.R) { if (c < row.items.length - 1) { HOME.cols[r] = c + 1; homePaint(); } }
      else if (k === KEY.OK) { openItem(row.items[c]); }
      return '';
    }
  };
  function homeLoad() {
    var v = $('vHome');
    v.innerHTML = '<div id="hero"><div id="heroShade"></div><div id="heroShade2"></div><div id="heroTx"><div id="heroKind"></div><div id="heroTitle"></div>' +
      '<div id="heroMeta"></div><div id="heroPlot"></div><div id="heroBtns"></div></div></div><div id="rowsWrap"><div id="rows"></div></div>' +
      '<div class="ld" id="homeLd" style="left:3.2rem;top:30rem">Cargando tu lista...</div>';
    HOME.rows = []; HOME.cols = []; HOME.r = -1;
    var plan = [], pend = 0;
    function addCats(kind, n, label) {
      pend++;
      cats(kind, function (e, cl) {
        for (var i = 0; i < cl.length && i < n; i++) { plan.push({ kind: kind, cat: cl[i], label: label, order: (kind === 'movie' ? i * 2 : i * 2 + 1) }); }
        if (--pend === 0) { fill(); }
      });
    }
    function fill() {
      plan.sort(function (a, b) { return a.order - b.order; });
      var got = 0, i;
      if (!plan.length) { $('homeLd').innerHTML = 'Tu lista no tiene películas ni series.'; return; }
      for (i = 0; i < plan.length; i++) {
        (function (p, idx) {
          items(p.kind, p.cat.id, function (e, list) {
            p.items = list.slice(0, 30);
            got++;
            if (got === plan.length) { homeRowsDone(plan); }
          });
        }(plan[i], i));
      }
    }
    addCats('movie', 5, 'Películas'); addCats('series', 4, 'Series');
  }
  function homeRowsDone(plan) {
    var ld = $('homeLd'); if (ld) { ld.parentNode.removeChild(ld); }
    HOME.catRows = [];
    for (var i = 0; i < plan.length; i++) { if (plan[i].items && plan[i].items.length) { HOME.catRows.push({ t: plan[i].cat.name, items: plan[i].items }); } }
    var hero = null;
    for (i = 0; i < HOME.catRows.length && !hero; i++) { hero = HOME.catRows[i].items[Math.floor(Math.random() * Math.min(8, HOME.catRows[i].items.length))]; }
    homeHero(hero);
    homeRefreshPersonal();
  }
  function homeRefreshPersonal() {
    if (!HOME.catRows) { return; }
    var rows = [], h = hist(), cw = [], i;
    for (i = 0; i < h.length && cw.length < 20; i++) { if (!h[i].done || h[i].it.k === 'ep') { cw.push(h[i].it); } }
    if (cw.length) { rows.push({ t: 'Continuar viendo', items: cw, cont: true }); }
    var fv = favs(); if (fv.length) { rows.push({ t: 'Mi lista', items: fv.slice(0, 30) }); }
    var keepT = HOME.rows[HOME.r] ? HOME.rows[HOME.r].t : null, keepC = HOME.cols[HOME.r] || 0;
    HOME.rows = rows.concat(HOME.catRows); HOME.cols = [];
    if (keepT) { for (i = 0; i < HOME.rows.length; i++) { if (HOME.rows[i].t === keepT) { HOME.r = i; HOME.cols[i] = Math.min(keepC, HOME.rows[i].items.length - 1); } } }
    if (HOME.r >= HOME.rows.length) { HOME.r = HOME.rows.length - 1; }
    homeRowsBuild();
  }
  function homeHero(it) {
    HOME.heroIt = it; if (!it) { return; }
    $('heroKind').innerHTML = it.k === 'series' ? 'S E R I E' : 'P E L Í C U L A';
    $('heroTitle').innerHTML = esc(it.name); $('heroMeta').innerHTML = it.rating ? '★ ' + esc(it.rating) : '';
    var hb = $('heroBtns'); hb.innerHTML = ''; HOME.heroBtns = [];
    var b1 = pointable(el('div', 'btn pri', '<span class="ic">▶</span>Reproducir'), function () { HOME.r = -1; HOME.hb = 0; HOME.active = true; homePaint(); }, function () { playFromCard(it); });
    var b2 = pointable(el('div', 'btn', '<span class="ic">ⓘ</span>Más información'), function () { HOME.r = -1; HOME.hb = 1; HOME.active = true; homePaint(); }, function () { openItem(it); });
    hb.appendChild(b1); hb.appendChild(b2); HOME.heroBtns = [b1, b2];
    bg($('hero'), small(it.img, 'w780'));
    var done = function (inf) { if (HOME.heroIt !== it) { return; } if (inf.back) { bg($('hero'), small(inf.back, 'w780')); } $('heroPlot').innerHTML = esc(inf.plot || ''); if (inf.year) { $('heroMeta').innerHTML = esc(inf.year) + (it.rating ? '   ★ ' + esc(it.rating) : ''); } };
    if (it.k === 'series') { seriesInfo(it, done); } else { vodInfo(it, done); }
    homePaint();
  }
  function homeRowsBuild() {
    var box = $('rows'); if (!box) { return; }
    box.innerHTML = ''; HOME.rowEls = [];
    for (var r = 0; r < HOME.rows.length; r++) {
      var row = HOME.rows[r], e = el('div', 'row'), s = el('div', 'rowS'), inner = el('div', 'rowI');
      e.appendChild(el('div', 'rowT', esc(row.t))); s.appendChild(inner); e.appendChild(s); box.appendChild(e);
      (function (r) {
        row.pool = new Pool(inner, false, function (cd) {
          pointable(cd, function () { HOME.r = r; HOME.cols[r] = cd._idx; HOME.active = true; homePaint(true); }, function () { openItem(HOME.rows[r].items[cd._idx]); });
        });
      }(r));
      row.cards = {}; row.shown = -1;
      row.inner = inner; HOME.rowEls.push(e);
    }
    homePaint();
  }
  function homePaint(fromPtr) {
    var R = HOME.rows, rr = rem(), i, r, c, row;
    if (HOME.heroBtns) { for (i = 0; i < HOME.heroBtns.length; i++) { cls(HOME.heroBtns[i], 'f', HOME.active && HOME.r === -1 && i === HOME.hb); } }
    var rowsEl = $('rows'); if (!rowsEl) { return; }
    var y = HOME.r <= 0 ? 0 : -(HOME.r * 16.6 + 13.5) * rr;
    if (!fromPtr) { tf(rowsEl, 0, y); }
    $('hero').style.opacity = HOME.r >= 1 ? '0.35' : '1'; $('heroTx').style.opacity = HOME.r >= 1 ? '0' : '1';
    for (r = 0; r < R.length; r++) {
      row = R[r]; c = HOME.cols[r] || 0;
      var near = Math.abs(r - Math.max(0, HOME.r)) <= 2;
      if (HOME.rowEls && HOME.rowEls[r]) { HOME.rowEls[r].style.opacity = r < HOME.r ? '0' : '1'; }
      var first = Math.max(0, Math.min(c - 3, row.items.length - 9));
      if (!fromPtr || r !== HOME.r) { tf(row.inner, -first * 9.3 * rr, 0); }
      /* solo las filas cercanas tienen tarjetas; cada una usa unas 12 tarjetas fijas que se reciclan */
      if (near && row.shown !== first) {
        row.shown = first;
        (function (row) {
          row.cards = row.pool.show(Math.max(0, first - 1), Math.min(row.items.length, first + 11), function (cd, i) { cd.style.left = (i * 9.3 * rr) + 'px'; },
            function (cd, i) { var it = row.items[i]; slotFill(cd, it, row.cont || it.k === 'movie' ? histPos(it) : null); });
        }(row));
      }
      for (i in row.cards) { if (row.cards.hasOwnProperty(i)) { cls(row.cards[i], 'f', HOME.active && r === HOME.r && +i === c); } }
    }
  }
  /* tarjeta elegida: película o serie → ficha; capítulo de "Continuar viendo" → sigue viendo; canal → en vivo */
  function openItem(it) {
    if (!it) { return; }
    if (it.k === 'live') { playLive(it, null); return; }
    if (it.k === 'ep') { withSubs(it, function () { playVod(it, null, true); }); return; }
    openDetail(it);
  }
  function playFromCard(it) {
    if (it.k === 'series') { openDetail(it, true); return; }
    playVod(it, null, true);
  }

  /* ---------- Películas / Series: categorías + cuadrícula ---------- */
  function catalogView(kind, vid) {
    var V = { kind: kind, zone: 'cats', loadT: 0, cur: '' };
    V.el = function () { return $(vid); };
    V.build = function () {
      var v = $(vid);
      v.innerHTML = '<div class="cats"></div><div class="grid"></div><div class="gridH"></div><div class="empty hide"></div>';
      var catsBox = v.querySelector('.cats'), gridBox = v.querySelector('.grid');
      V.gridH = v.querySelector('.gridH'); V.empty = v.querySelector('.empty');
      V.grid = new Grid(gridBox, function (it) { openItem(it); });
      V.grid.onPtr = function () { V.zone = 'grid'; V.cl.active = false; V.cl.focusPaint(); };
      V.cl = new VList(catsBox, 2.9, function (c) { return el('div', 'ct ell', esc(c.name)); }, function (c, i) { V.pick(i, true); }, function (c, i) { V.later(i); });
      V.cl.onPtr = function () { V.zone = 'cats'; V.grid.active = false; V.grid.focusPaint(); };
      V.gridH.innerHTML = 'Cargando categorías...';
      cats(kind, function (e, cl) {
        if (!cl.length) { V.gridH.innerHTML = e ? 'No se pudo cargar (' + esc(e) + ')' : 'No hay categorías.'; return; }
        V.cats = cl; V.cl.set(cl, 0); V.pick(0, false);
      });
    };
    V.later = function (i) { clearTimeout(V.loadT); V.loadT = setTimeout(function () { V.pick(i, false); }, 350); };
    V.pick = function (i, enter) {
      clearTimeout(V.loadT);
      var c = V.cats && V.cats[i]; if (!c) { return; }
      V.cl.sel = i; V.cl.focusPaint();
      if (V.cur === c.id && V.grid.list.length) { if (enter) { V.zone = 'grid'; V.paintZone(); } return; }
      if (V.cur === c.id && V.busy === c.id) { V.wantGrid = V.wantGrid || enter; return; }   /* ya se está cargando */
      if (V.cur !== c.id) { cancelKey(V.req); }
      V.cur = c.id; V.busy = c.id; V.wantGrid = enter; V.gridH.innerHTML = 'Cargando ' + esc(c.name) + '...'; cls(V.empty, 'hide', true); V.grid.set([]);
      V.req = items(kind, c.id, function (e, list) {
        if (V.busy === c.id) { V.busy = null; }
        if (V.cur !== c.id) { return; }
        enter = enter || V.wantGrid;
        V.gridH.innerHTML = '';
        if (!list.length) { V.empty.innerHTML = e ? 'No se pudo cargar esta categoría (' + esc(e) + ').' : 'Esta categoría está vacía.'; cls(V.empty, 'hide', false); return; }
        V.grid.set(list);
        if (enter) { V.zone = 'grid'; }
        V.paintZone();
      });
    };
    V.paintZone = function () { V.cl.active = MAIN.zone === 'view' && V.zone === 'cats'; V.grid.active = MAIN.zone === 'view' && V.zone === 'grid'; V.cl.focusPaint(); V.grid.focusPaint(); };
    V.show = function () { if (V.grid) { V.grid.metrics(); } };
    V.refresh = function () { if (V.grid && V.grid.list.length) { V.grid.redraw(); } };
    V.blur = function () { if (V.cl) { V.cl.active = false; V.grid.active = false; V.cl.focusPaint(); V.grid.focusPaint(); } };
    V.focusIn = function () { if (!V.cl) { return; } V.paintZone(); };
    V.key = function (k) {
      if (!V.cl) { return k === KEY.U ? 'up' : ''; }
      if (V.zone === 'cats') {
        if (k === KEY.R || k === KEY.OK) { if (k === KEY.OK || V.grid.list.length) { V.pick(V.cl.f, true); } return ''; }
        var r = V.cl.key(k); if (r === 'up') { return 'up'; } return '';
      }
      var g = V.grid.key(k);
      if (g === 'left') { V.zone = 'cats'; V.paintZone(); }
      else if (g === 'up') { return 'up'; }
      return '';
    };
    V.back = function () { if (V.zone === 'grid') { V.zone = 'cats'; V.paintZone(); return true; } return false; };
    return V;
  }
  VIEWS.movie = catalogView('movie', 'vMovie');
  VIEWS.series = catalogView('series', 'vSeries');

  /* ---------- TV en vivo ---------- */
  var LIVE = { zone: 'cats', list: [], cur: '', catIdx: 0 };
  VIEWS.live = {
    el: function () { return $('vLive'); },
    build: function () {
      var v = $('vLive');
      v.innerHTML = '<div class="cats"></div><div class="chs"></div><div class="liveSide"></div><div class="empty hide"></div>';
      LIVE.side = v.querySelector('.liveSide'); LIVE.empty = v.querySelector('.empty');
      LIVE.cl = new VList(v.querySelector('.cats'), 2.9, function (c) { return el('div', 'ct ell', esc(c.name)); }, function (c, i) { livePick(i, true); }, function (c, i) { clearTimeout(LIVE.t); LIVE.t = setTimeout(function () { livePick(i, false); }, 350); });
      LIVE.cl.onPtr = function () { LIVE.zone = 'cats'; livePaint(); };
      LIVE.ch = new VList(v.querySelector('.chs'), 4.6, function (c, i) {
        var r = el('div', 'ch'); var lg = el('div', 'chL'); r.appendChild(lg); r.appendChild(el('div', 'chN ell', esc((i + 1) + '   ' + c.name)));
        if (c.img) { bg(lg, c.img); } return r;
      }, function (c, i) { playLive(c, LIVE.list, i); }, function (c) { LIVE.side.innerHTML = '<b>' + esc(c.name) + '</b>OK para ver en pantalla completa.<br>Durante el canal: ▲ ▼ cambian de canal.'; });
      LIVE.ch.onPtr = function () { LIVE.zone = 'ch'; livePaint(); };
      LIVE.side.innerHTML = 'Cargando canales...';
      cats('live', function (e, cl) {
        var fv = [], f = favs(), i;
        for (i = 0; i < f.length; i++) { if (f[i].k === 'live') { fv.push(f[i]); } }
        LIVE.cats = (fv.length ? [{ id: '#fav', name: '★ Mis canales' }] : []).concat(cl).concat(cl.length ? [{ id: '', name: 'Todos los canales' }] : []);
        if (!cl.length) { LIVE.side.innerHTML = e ? 'No se pudieron cargar los canales (' + esc(e) + ').' : 'Tu lista no tiene canales.'; return; }
        LIVE.cl.set(LIVE.cats, 0); livePick(0, false);
      });
    },
    show: function () { },
    blur: function () { if (LIVE.cl) { LIVE.cl.active = false; LIVE.ch.active = false; LIVE.cl.focusPaint(); LIVE.ch.focusPaint(); } },
    focusIn: function () { livePaint(); },
    key: function (k) {
      if (!LIVE.cl) { return k === KEY.U ? 'up' : ''; }
      if (LIVE.zone === 'cats') {
        if (k === KEY.R || k === KEY.OK) { livePick(LIVE.cl.f, true); return ''; }
        return LIVE.cl.key(k) === 'up' ? 'up' : '';
      }
      var r = LIVE.ch.key(k);
      if (r === 'left') { LIVE.zone = 'cats'; livePaint(); }
      else if (r === 'up') { return 'up'; }
      return '';
    },
    back: function () { if (LIVE.zone === 'ch') { LIVE.zone = 'cats'; livePaint(); return true; } return false; }
  };
  function livePaint() {
    if (!LIVE.cl) { return; }
    LIVE.cl.active = MAIN.zone === 'view' && LIVE.zone === 'cats'; LIVE.ch.active = MAIN.zone === 'view' && LIVE.zone === 'ch';
    LIVE.cl.focusPaint(); LIVE.ch.focusPaint();
  }
  function livePick(i, enter) {
    clearTimeout(LIVE.t);
    var c = LIVE.cats[i]; if (!c) { return; }
    LIVE.cl.sel = i; LIVE.cl.focusPaint();
    if (LIVE.cur === c.id && LIVE.list.length) { if (enter) { LIVE.zone = 'ch'; livePaint(); } return; }
    if (LIVE.cur === c.id && LIVE.busy === c.id) { LIVE.wantCh = LIVE.wantCh || enter; return; }   /* ya se está cargando */
    if (LIVE.cur !== c.id) { cancelKey(LIVE.req); }
    LIVE.busy = c.id; LIVE.wantCh = enter;
    LIVE.cur = c.id; cls(LIVE.empty, 'hide', true); LIVE.ch.set([]); LIVE.side.innerHTML = 'Cargando ' + esc(c.name) + '...';
    function got(list) {
      if (LIVE.busy === c.id) { LIVE.busy = null; }
      if (LIVE.cur !== c.id) { return; }
      enter = enter || LIVE.wantCh;
      LIVE.list = list; LIVE.ch.set(list, 0);
      LIVE.side.innerHTML = list.length ? '<b>' + esc(c.name) + '</b>' + list.length + ' canales' : 'No hay canales en esta categoría.';
      if (enter && list.length) { LIVE.zone = 'ch'; }
      livePaint();
    }
    if (c.id === '#fav') { var f = favs(), o = []; for (var j = 0; j < f.length; j++) { if (f[j].k === 'live') { o.push(f[j]); } } got(o); return; }
    LIVE.req = items('live', c.id, function (e, list) { if (e && !list.length && LIVE.cur === c.id) { LIVE.busy = null; LIVE.side.innerHTML = 'No se pudo cargar (' + esc(e) + ').'; return; } got(list); });
  }

  /* ---------- Mi lista ---------- */
  VIEWS.fav = {
    el: function () { return $('vFav'); },
    build: function () {
      $('vFav').innerHTML = '<div class="grid" style="left:3.2rem"></div><div class="gridH" style="left:3.2rem"></div>';
      VIEWS.fav.g = new Grid($('vFav').querySelector('.grid'), function (it) { openItem(it); });
      VIEWS.fav.h = $('vFav').querySelector('.gridH');
    },
    show: function () { this.fill(); },
    refresh: function () { this.fill(); },
    fill: function () {
      var f = favs(); this.g.metrics(); var keep = this.g.f; this.g.set(f); this.g.f = Math.min(keep, Math.max(0, f.length - 1)); this.g.redraw();
      this.h.innerHTML = f.length ? '' : 'Todavía no agregaste nada. En la ficha de una película o serie elige «Mi lista».';
      this.h.style.top = f.length ? '6.2rem' : '9rem';
    },
    blur: function () { this.g.active = false; this.g.focusPaint(); },
    focusIn: function () { this.g.active = true; this.g.focusPaint(); },
    key: function (k) { return this.g.key(k) === 'up' ? 'up' : ''; }
  };

  /* ---------- Buscar (con el teclado de LG: campo de texto que al pulsar OK abre el teclado de la TV) ---------- */
  var SR = { q: '', zone: 'inp', t: 0, all: null };
  VIEWS.search = {
    el: function () { return $('vSearch'); },
    build: function () {
      var v = $('vSearch');
      v.innerHTML = '<div id="kb"><input id="srI" type="text" placeholder="Escribe un título" autocomplete="off" autocorrect="off" spellcheck="false"><div id="kbH">Pulsa OK para abrir el teclado de la TV</div></div>' +
        '<div id="srch"><div class="grid"></div><div class="gridH"></div><div class="empty hide"></div></div>';
      var inp = $('srI'); SR.inp = inp;
      inp.onmouseover = function () { SR.zone = 'inp'; MAIN.zone = 'view'; srPaint(); };
      inp.addEventListener('input', function () { SR.q = inp.value.slice(0, 40); clearTimeout(SR.t); SR.t = setTimeout(srRun, 600); }, false);
      inp.addEventListener('keydown', function (e) {
        var k = e.keyCode;
        /* con el teclado de LG abierto, OK/Listo busca y Atrás/arriba/abajo lo cierran (las flechas izq/der mueven el cursor) */
        if (k === KEY.OK || k === KEY.U || k === KEY.D || k === KEY.BACK || k === KEY.ESC) {
          e.preventDefault(); e.stopPropagation(); try { inp.blur(); } catch (x) {}
          SR.q = inp.value.slice(0, 40); clearTimeout(SR.t); srRun();
          if (k === KEY.D && SR.grid.list.length) { SR.zone = 'res'; }
          srPaint();
        }
      }, false);
      inp.addEventListener('blur', function () { srPaint(); }, false);
      SR.grid = new Grid(v.querySelector('#srch .grid'), function (it) { openItem(it); });
      SR.grid.onPtr = function () { SR.zone = 'res'; srPaint(); };
      SR.h = v.querySelector('#srch .gridH'); SR.empty = v.querySelector('#srch .empty');
      SR.h.innerHTML = 'Busca películas, series y canales de tu lista.';
    },
    show: function () { if (SR.grid) { SR.grid.metrics(); } },
    blur: function () { SR.active = false; try { SR.inp.blur(); } catch (x) {} srPaint(); },
    focusIn: function () { SR.active = true; srPaint(); },
    key: function (k) {
      if (SR.zone === 'res') {
        var g = SR.grid.key(k);
        if (g === 'up') { SR.zone = 'inp'; srPaint(); }
        return '';
      }
      if (k === KEY.U) { return 'up'; }
      if ((k === KEY.D || k === KEY.R) && SR.grid.list.length) { SR.zone = 'res'; srPaint(); return ''; }
      if (k === KEY.OK) { try { SR.inp.focus(); } catch (x) {} srPaint(); return ''; }
      return '';
    }
  };
  function srPaint() {
    if (!SR.inp) { return; }
    cls(SR.inp, 'f', SR.active !== false && MAIN.zone === 'view' && SR.zone === 'inp');
    if (SR.grid) { SR.grid.active = MAIN.zone === 'view' && SR.zone === 'res'; SR.grid.focusPaint(); }
  }
  function fold(s) { return String(s || '').toLowerCase().replace(/[áàä]/g, 'a').replace(/[éèë]/g, 'e').replace(/[íìï]/g, 'i').replace(/[óòö]/g, 'o').replace(/[úùü]/g, 'u'); }
  function srRun() {
    var q = fold(SR.q).replace(/^\s+|\s+$/g, '');
    if (q.length < 2) { SR.grid.set([]); SR.h.innerHTML = q ? 'Escribe al menos 2 letras.' : 'Busca películas, series y canales de tu lista.'; cls(SR.empty, 'hide', true); return; }
    var kinds = ['movie', 'series', 'live'], got = 0, res = { movie: [], series: [], live: [] };
    SR.h.innerHTML = 'Buscando «' + esc(SR.q) + '»... (la primera vez tarda un poco)';
    var mine = q;
    for (var i = 0; i < kinds.length; i++) {
      (function (kind) {
        items(kind, '', function (e, list) {
          if (fold(SR.q).replace(/^\s+|\s+$/g, '') !== mine) { return; }
          var o = [], words = mine.split(' ');
          for (var j = 0; j < list.length && o.length < 60; j++) {
            var n = fold(list[j].name), ok = true;
            for (var w = 0; w < words.length; w++) { if (words[w] && n.indexOf(words[w]) < 0) { ok = false; break; } }
            if (ok) { o.push(list[j]); }
          }
          res[kind] = o;
          if (++got === kinds.length) {
            var all = res.movie.concat(res.series).concat(res.live);
            SR.grid.set(all); srPaint();
            SR.h.innerHTML = all.length ? all.length + ' resultado' + (all.length > 1 ? 's' : '') + ' para «' + esc(SR.q) + '»' : '';
            SR.empty.innerHTML = 'No encontré «' + esc(SR.q) + '» en tu lista.'; cls(SR.empty, 'hide', !!all.length);
          }
        });
      }(kinds[i]));
    }
  }

  /* ---------- Ajustes ---------- */
  var SET = { f: 0, els: [] };
  VIEWS.set = {
    el: function () { return $('vSet'); },
    build: function () { },
    show: function () { setBuild(); },
    refresh: function () { setBuild(); },
    blur: function () { SET.active = false; setPaint(); },
    focusIn: function () { SET.active = true; setPaint(); },
    key: function (k) {
      if (k === KEY.U) { if (SET.f === 0) { return 'up'; } SET.f--; }
      else if (k === KEY.D) { if (SET.f < SET.opts.length - 1) { SET.f++; } }
      else if (k === KEY.OK) { SET.opts[SET.f].ok(); return ''; }
      setPaint(); return '';
    }
  };
  function setBuild() {
    var fmt = store.get('v4_livefmt_' + SRC, '');
    SET.opts = [
      { t: 'Lista IPTV', v: acct ? acctLabel(acct) : '', ok: acctMenu },
      { t: 'Formato de los canales', v: fmt === 'ts' ? 'TS' : fmt === 'm3u8' ? 'HLS (m3u8)' : 'Automático', ok: function () {
        pop('Formato de los canales', 'Si los canales no abren, prueba el otro formato.', [
          { t: 'Automático', sel: !fmt, ok: function () { store.del('v4_livefmt_' + SRC); setBuild(); } },
          { t: 'HLS (m3u8)', sel: fmt === 'm3u8', ok: function () { store.set('v4_livefmt_' + SRC, 'm3u8'); setBuild(); } },
          { t: 'TS', sel: fmt === 'ts', ok: function () { store.set('v4_livefmt_' + SRC, 'ts'); setBuild(); } }]);
      } },
      { t: 'Modo ligero (webOS 2)', v: (store.get('v4_w2', '') === 'on' ? 'Activado' : store.get('v4_w2', '') === 'off' ? 'Desactivado' : 'Automático · ' + (W2AUTO ? 'activo' : 'apagado')), ok: function () {
        var m = store.get('v4_w2', '');
        pop('Modo ligero (webOS 2)', 'Para TVs con el navegador Chrome 38: arranque con colchón, saltos más seguros, catálogo sin animaciones y carátulas más livianas. En TVs más nuevas no hace falta.', [
          { t: 'Automático (esta TV: ' + (W2AUTO ? 'sí' : 'no') + ')', sel: !m, ok: function () { store.del('v4_w2'); w2Detect(); resetViews(); setBuild(); } },
          { t: 'Activado', sel: m === 'on', ok: function () { store.set('v4_w2', 'on'); w2Detect(); resetViews(); setBuild(); } },
          { t: 'Desactivado', sel: m === 'off', ok: function () { store.set('v4_w2', 'off'); w2Detect(); resetViews(); setBuild(); } }]);
      } }
    ].concat(esWebOS2 ? [
      { t: 'Reproductor de películas', v: store.get('v4_vodp', 'app') === 'tv' ? 'Nativo de TV' : 'Interno de la app', ok: function () {
        var m = store.get('v4_vodp', 'app');
        pop('Reproductor de películas', 'Películas y series. «Interno de la app»: «Continuar viendo», idiomas y subtítulos de la app. «Nativo de TV»: el reproductor de LG (no recuerda el minuto). Los canales en vivo siempre van en la app.', [
          { t: 'Interno de la app (Recomendado)', sel: m !== 'tv', ok: function () { store.del('v4_vodp'); setBuild(); } },
          { t: 'Nativo de TV', sel: m === 'tv', ok: function () { store.set('v4_vodp', 'tv'); setBuild(); } }]);
      } }] : []).concat([
      { t: 'Borrar «Continuar viendo»', v: '', ok: function () { pop('¿Borrar «Continuar viendo»?', 'Se olvida por dónde ibas en cada película y serie de esta lista.', [{ t: 'Borrar', ok: function () { store.del('v4_h_' + SRC); toast('Listo'); } }, { t: 'Cancelar' }], { f: 1 }); } },
      { t: 'Buscar actualizaciones', v: 'Versión ' + VERSION, ok: function () { checkUpdate(true); } },
      { t: 'Versión de fábrica', v: (window.RT_FAB || VERSION === FAB_VER ? 'En uso · ' : 'Volver a la ') + FAB_VER, ok: fabMenu },
      { t: 'Acerca de YarcoTV', v: '', ok: function () {
        pop('YarcoTV ' + VERSION, 'Tu lista IPTV en tu TV LG. Los videos se reproducen directo con el reproductor de la TV. El contenido para adultos está siempre oculto.' +
          '\nTV: ' + (DEV.model ? DEV.model + ' · ' : '') + (DEV.sdk ? 'webOS ' + DEV.sdk : OLDWK ? 'webOS 1/2' : CHROME ? 'navegador Chrome ' + CHROME : 'desconocida'), [{ t: 'Cerrar' }]);
      } }]);
    var L = $('vSet'); L.innerHTML = '<div class="setL"></div>'; var box = L.firstChild; SET.els = [];
    for (var i = 0; i < SET.opts.length; i++) {
      (function (i) {
        var o = SET.opts[i], e = el('div', 'st', esc(o.t) + '<span class="v ell">' + esc(o.v) + '</span>');
        pointable(e, function () { SET.f = i; SET.active = true; setPaint(); }, function () { o.ok(); });
        box.appendChild(e); SET.els.push(e);
      }(i));
    }
    SET.f = Math.min(SET.f, SET.opts.length - 1); setPaint();
  }
  function setPaint() { for (var i = 0; i < SET.els.length; i++) { cls(SET.els[i], 'f', SET.active && MAIN.zone === 'view' && i === SET.f); } }
  function acctMenu() {
    var o = [{ t: 'TUS LISTAS', hd: true }], i;
    for (i = 0; i < accts.length; i++) {
      (function (a) { o.push({ t: acctLabel(a), sel: acct && a.host === acct.host && a.user === acct.user, ok: function () { switchAcct(a); } }); }(accts[i]));
    }
    o.push({ t: '＋ Agregar otra lista', ok: function () { showScreen(LOGIN, { back: true }); } });
    if (accts.length > 1) { o.push({ t: 'Quitar una lista...', ok: removeAcctMenu }); }
    pop('Lista IPTV', 'Elige qué lista ver.', o);
  }
  function removeAcctMenu() {
    var o = [];
    for (var i = 0; i < accts.length; i++) {
      (function (a, i) { o.push({ t: acctLabel(a), ok: function () { accts.splice(i, 1); store.set('tl_accts', accts); toast('Lista quitada'); if (acct && a.host === acct.host && a.user === acct.user) { switchAcct(accts[0]); } else { setBuild(); } } }); }(accts[i], i));
    }
    pop('¿Qué lista quitar?', '', o);
  }
  function switchAcct(a) {
    toast('Conectando con ' + acctLabel(a) + '...', 20000);
    login(a, function () { toast('Lista cambiada'); resetViews(); openView(0); }, function (e) { toast(e, 6000); });
  }
  function resetViews() {
    for (var k in VIEWS) { if (VIEWS.hasOwnProperty(k)) { VIEWS[k].built = false; var e = VIEWS[k].el(); if (e) { e.innerHTML = ''; } } }
    HOME.rows = []; HOME.catRows = null; LIVE.cl = null; LIVE.cur = ''; LIVE.list = []; SR.q = ''; SR.grid = null;
  }

  /* ================= ficha de película o serie ================= */
  var DET = { el: null, it: null, inf: null, zone: 'btns', bf: 0, sf: 0, ef: 0, btns: [], seasonEls: [], epEls: [] };
  function openDetail(it, autoplay) {
    DET.it = it; DET.inf = null; DET.zone = 'btns'; DET.bf = 0; DET.sf = 0; DET.ef = 0; DET.auto = !!autoplay;
    showScreen(DETS);
  }
  var DETS = {
    el: null,
    enter: function () {
      var it = DET.it;
      $('detTitle').innerHTML = esc(it.name); $('detMeta').innerHTML = ''; $('detPlot').innerHTML = 'Cargando...'; $('detCast').innerHTML = '';
      bg($('detPo'), small(it.img, 'w342')); bg($('detBg'), small(it.img, 'w342')); $('detBg').style.opacity = '0.35';
      $('detSeas').innerHTML = ''; $('detEps').innerHTML = ''; DET.seasonEls = []; DET.epEls = [];
      DET.more = []; DET.moreEls = []; DET.mf = 0; $('detMoreI').innerHTML = ''; cls($('detMore'), 'hide', true);
      if (it.k === 'movie') { detMore(it); }
      detButtons();
      var mine = it;
      var done = function (inf) {
        if (DET.it !== mine) { return; }
        DET.inf = inf;
        var meta = '';
        if (inf.rating && +inf.rating > 0) { meta += '<span class="r">★ ' + esc(inf.rating) + '</span>'; }
        if (inf.year) { meta += esc(inf.year) + '   '; }
        if (inf.dur) { meta += esc(String(inf.dur).replace(/^00:/, '')) + '   '; }
        if (inf.seasons) { meta += inf.seasons.length + ' temporada' + (inf.seasons.length === 1 ? '' : 's') + '   '; }
        if (inf.genre) { meta += esc(inf.genre); }
        $('detMeta').innerHTML = meta;
        $('detPlot').innerHTML = esc(inf.plot || 'Sin descripción.');
        $('detCast').innerHTML = (inf.cast ? 'Reparto: ' + esc(inf.cast) : '') + (inf.director ? '<br>Dirección: ' + esc(inf.director) : '');
        if (inf.back) { bg($('detBg'), small(inf.back, 'w780')); $('detBg').style.opacity = '1'; }
        if (inf.poster) { bg($('detPo'), small(inf.poster, 'w342')); }
        if (inf.ext && mine.k === 'movie') { mine.ext = inf.ext; if (!esWebOS2) { subsProbe(mine, function () {}); } }
        if (mine.k === 'series') {
          var last = seriesLast(mine);
          DET.sf = 0;
          if (last) { for (var s = 0; s < inf.seasons.length; s++) { if (inf.seasons[s].n === last.it.season) { DET.sf = s; } } }
          detSeasons(); detEpisodes(last ? last.it.id : null);
          if (DET.eps && DET.eps[DET.ef] && !esWebOS2) { subsProbe(DET.eps[DET.ef], function () {}); }
          if (DET.auto) { DET.auto = false; detPlayMain(); return; }
        }
        detButtons(); detPaint();
      };
      if (it.k === 'series') { seriesInfo(it, done); } else { vodInfo(it, done); }
      detPaint();
    },
    key: function (k) {
      if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { showScreen(MAIN); return; }
      var hasS = DET.seasonEls.length > 0, hasE = DET.epEls.length > 0;
      if (DET.zone === 'btns') {
        if (k === KEY.L) { DET.bf = Math.max(0, DET.bf - 1); }
        else if (k === KEY.R) { DET.bf = Math.min(DET.btns.length - 1, DET.bf + 1); }
        else if (k === KEY.D) { if (hasS) { DET.zone = 'seas'; } else if (hasE) { DET.zone = 'eps'; } else if (DET.moreEls.length) { DET.zone = 'more'; } }
        else if (k === KEY.OK) { if (DET.btns[DET.bf]) { DET.btns[DET.bf]._po(); } return; }
      } else if (DET.zone === 'seas') {
        if (k === KEY.L && DET.sf > 0) { DET.sf--; detSeasonPick(); }
        else if (k === KEY.R && DET.sf < DET.seasonEls.length - 1) { DET.sf++; detSeasonPick(); }
        else if (k === KEY.U) { DET.zone = 'btns'; }
        else if (k === KEY.D && hasE) { DET.zone = 'eps'; }
        else if (k === KEY.OK && hasE) { DET.zone = 'eps'; }
      } else if (DET.zone === 'more') {
        if (k === KEY.L && DET.mf > 0) { DET.mf--; }
        else if (k === KEY.R && DET.mf < DET.moreEls.length - 1) { DET.mf++; }
        else if (k === KEY.U) { DET.zone = 'btns'; }
        else if (k === KEY.OK) { var m = DET.more[DET.mf]; if (m) { openDetail(m); } return; }
      } else if (DET.zone === 'eps') {
        if (k === KEY.L && DET.ef > 0) { DET.ef--; detProbeLater(); }
        else if (k === KEY.R && DET.ef < DET.epEls.length - 1) { DET.ef++; detProbeLater(); }
        else if (k === KEY.U) { DET.zone = hasS ? 'seas' : 'btns'; }
        else if (k === KEY.OK) { var ep = DET.eps[DET.ef]; if (ep) { withSubs(ep, function () { playVod(ep, DET.it, true); }); } return; }
      }
      detPaint();
    }
  };
  /* al quedarse en un capítulo, se leen sus subtítulos (sin ningún video abierto) */
  var DPT = 0;
  function detProbeLater() { clearTimeout(DPT); subsAbort(); var ep = DET.eps && DET.eps[DET.ef]; DPT = setTimeout(function () { if (SCR === DETS && ep && !esWebOS2) { subsProbe(ep, function () {}); } }, 350); }
  function seriesLast(s) { var h = hist(); for (var i = 0; i < h.length; i++) { if (h[i].it.k === 'ep' && h[i].it.sid === s.id) { return h[i]; } } return null; }
  /* siguiente capítulo después de uno terminado */
  function nextEp(ep) {
    var inf = INFO['s' + ep.sid]; if (!inf) { return null; }
    for (var s = 0; s < inf.seasons.length; s++) {
      var L = inf.seasons[s].eps;
      for (var i = 0; i < L.length; i++) {
        if (L[i].id === ep.id) { if (i + 1 < L.length) { return L[i + 1]; } if (s + 1 < inf.seasons.length && inf.seasons[s + 1].eps.length) { return inf.seasons[s + 1].eps[0]; } return null; }
      }
    }
    return null;
  }
  function detPlayMain() {
    var it = DET.it;
    if (it.k === 'series') {
      var inf = DET.inf; if (!inf || !inf.seasons.length) { toast('Esta serie todavía no tiene capítulos.'); return; }
      var last = seriesLast(it), ep = null;
      if (last) { ep = last.done ? nextEp(last.it) || last.it : findEp(inf, last.it.id) || last.it; }
      if (!ep) { ep = inf.seasons[0].eps[0]; }
      withSubs(ep, function () { playVod(ep, it, true); });
    } else { withSubs(it, function () { playVod(it, null, true); }); }
  }
  function findEp(inf, id) { for (var s = 0; s < inf.seasons.length; s++) { for (var i = 0; i < inf.seasons[s].eps.length; i++) { if (inf.seasons[s].eps[i].id === id) { return inf.seasons[s].eps[i]; } } } return null; }
  function detButtons() {
    var it = DET.it, box = $('detBtns'); box.innerHTML = ''; DET.btns = [];
    var h = it.k === 'movie' ? histPos(it) : null, last = it.k === 'series' ? seriesLast(it) : null, label = 'Reproducir';
    if (h && h.pos > 30 && !h.done) { label = 'Continuar ' + clock(h.pos); }
    if (last) { label = (last.done ? 'Siguiente: ' : 'Continuar ') + 'T' + last.it.season + ':E' + last.it.num; }
    function add(txt, pri, fn) {
      var i = DET.btns.length, b = pointable(el('div', 'btn' + (pri ? ' pri' : ''), txt), function () { DET.zone = 'btns'; DET.bf = i; detPaint(); }, fn);
      box.appendChild(b); DET.btns.push(b);
    }
    add('<span class="ic">▶</span>' + esc(label), true, detPlayMain);
    if (h && h.pos > 30 && !h.done) { add('<span class="ic">↺</span>Desde el inicio', false, function () { playVod(it, null, false); }); }
    add(isFav(it) ? '✓ En Mi lista' : '＋ Mi lista', false, function () { var on = favToggle(it); toast(on ? 'Agregado a Mi lista' : 'Quitado de Mi lista'); detButtons(); detPaint(); });
    DET.bf = Math.min(DET.bf, DET.btns.length - 1);
  }
  function detSeasons() {
    var box = $('detSeas'), inf = DET.inf; box.innerHTML = ''; DET.seasonEls = [];
    for (var i = 0; i < inf.seasons.length; i++) {
      (function (i) {
        var e = pointable(el('div', 'sn', 'Temporada ' + inf.seasons[i].n), function () { DET.zone = 'seas'; if (DET.sf !== i) { DET.sf = i; detSeasonPick(); } detPaint(); }, function () { DET.zone = 'eps'; detPaint(); });
        box.appendChild(e); DET.seasonEls.push(e);
      }(i));
    }
  }
  function detSeasonPick() { DET.ef = 0; detEpisodes(null); detProbeLater(); }
  function detEpisodes(focusId) {
    var box = $('detEps'), inf = DET.inf, S = inf.seasons[DET.sf]; box.innerHTML = ''; DET.epEls = []; DET.eps = S ? S.eps : [];
    for (var i = 0; i < DET.eps.length; i++) {
      (function (i) {
        var ep = DET.eps[i], e = el('div', 'ep');
        var im = el('div', 'epI', '<div class="epN">' + ep.num + '</div>');
        if (ep.img || DET.it.img) { bg(im, small(ep.img || inf.back || DET.it.img, 'w300')); }
        e.appendChild(im); e.appendChild(el('div', 'epT ell', esc(ep.name))); e.appendChild(el('div', 'epD', esc(ep.plot || (ep.dur ? String(ep.dur).replace(/^00:/, '') : ''))));
        cardProg(e, histPos(ep));
        pointable(e, function () { DET.zone = 'eps'; DET.ef = i; detPaint(true); }, function () { withSubs(ep, function () { playVod(ep, DET.it, true); }); });
        if (focusId && ep.id === focusId) { DET.ef = i; }
        box.appendChild(e); DET.epEls.push(e);
      }(i));
    }
    detPaint();
  }
  /* películas: debajo de la ficha, más títulos de la misma categoría (llena el espacio vacío) */
  function detMore(it) {
    var mine = it;
    cats('movie', function (e, cl) {
      var name = ''; for (var i = 0; i < cl.length; i++) { if (cl[i].id === it.cat) { name = cl[i].name; } }
      items('movie', it.cat, function (e2, list) {
        if (DET.it !== mine) { return; }
        var o = [];
        for (var j = 0; j < list.length && o.length < 24; j++) { if (list[j].id !== it.id) { o.push(list[j]); } }
        if (!o.length) { return; }
        DET.more = o; DET.moreEls = [];
        $('detMoreT').innerHTML = name ? 'Más de ' + esc(name) : 'Más títulos';
        var box = $('detMoreI'); box.innerHTML = '';
        for (j = 0; j < o.length; j++) {
          (function (j) {
            var c = cardFor(o[j]);
            pointable(c, function () { DET.zone = 'more'; DET.mf = j; detPaint(true); }, function () { openDetail(DET.more[j]); });
            box.appendChild(c); DET.moreEls.push(c); if (j < 14) { cardImg(c); }
          }(j));
        }
        for (j = 14; j < DET.moreEls.length; j++) { cardImg(DET.moreEls[j]); }
        cls($('detMore'), 'hide', false); detPaint();
      });
    });
  }
  function detPaint(fromPtr) {
    var i;
    for (i = 0; i < DET.btns.length; i++) { cls(DET.btns[i], 'f', DET.zone === 'btns' && i === DET.bf); }
    for (i = 0; i < DET.seasonEls.length; i++) { cls(DET.seasonEls[i], 'sel', i === DET.sf); cls(DET.seasonEls[i], 'f', DET.zone === 'seas' && i === DET.sf); }
    for (i = 0; i < DET.epEls.length; i++) { cls(DET.epEls[i], 'f', DET.zone === 'eps' && i === DET.ef); }
    for (i = 0; i < DET.moreEls.length; i++) { cls(DET.moreEls[i], 'f', DET.zone === 'more' && i === DET.mf); }
    if (!fromPtr && DET.moreEls.length) { tf($('detMoreI'), -Math.max(0, Math.min(DET.mf - 3, DET.moreEls.length - 9)) * 9.3 * rem(), 0); }
    if (!fromPtr) { tf($('detEps'), -Math.max(0, DET.ef - 2) * 17.9 * rem(), 0); }
  }

  /* ================= reproductor =================
     Un <video> nuevo por cada apertura, con el enlace directo del proveedor (como IPTV Smarters).
     A la TV no se le consulta nada hasta que la imagen ya avanza. */
  var PL = null, V = null;
  var PLS = { el: null };
  /* tipo MIME según la extensión del enlace: ayuda al reproductor de la TV a elegir su decodificador */
  var MIMES = { m3u8: 'application/vnd.apple.mpegurl', ts: 'video/mp2t', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4',
    mkv: 'video/x-matroska', webm: 'video/webm', avi: 'video/x-msvideo' };
  function mimeOf(url) { var m = /\.([a-z0-9]{2,4})(\?|#|$)/i.exec(String(url || '')); return m ? MIMES[m[1].toLowerCase()] || '' : ''; }
  function vidNew() {
    destruirReproductor();
    var box = $('vbox'); V = document.createElement('video');
    V.setAttribute('preload', 'auto');
    var evs = ['loadedmetadata', 'canplay', 'canplaythrough', 'playing', 'pause', 'play', 'waiting', 'stalled', 'seeking', 'seeked', 'timeupdate', 'ended', 'error', 'progress'];
    for (var i = 0; i < evs.length; i++) { (function (n, v) { v.addEventListener(n, function () { if (V === v) { onVid(n); } }, false); }(evs[i], V)); }
    box.appendChild(V);
    return V;
  }
  /* pone el enlace con <source type="...">. Si el navegador dice que no conoce ese tipo
     (canPlayType vacío), se deja sin "type": así nunca se salta el video por la etiqueta. */
  /* mode (solo webOS 2): 'opt' = type con mediaOption para el reproductor de LG; 'none' = sin type */
  var MOPT = ';mediaOption=' + encodeURIComponent('{"htmlMediaOption":{"useMediaPlayer":true}}');
  function vidSource(v, url, mode) {
    var type = mimeOf(url), can = '';
    if (mode) {
      var src0 = document.createElement('source');
      src0.setAttribute('src', url);
      if (mode === 'mp4') { src0.setAttribute('type', MIMES.mp4); }
      if (mode === 'opt') { src0.setAttribute('type', ((PL && PL.realMime) || type || (/\/live\//i.test(url) ? MIMES.ts : MIMES.mp4)) + MOPT); }
      src0.addEventListener('error', function () { if (V === v) { onVid('error'); } }, false);
      v.appendChild(src0);
      try { v.load(); } catch (e0) {}
      return;
    }
    try { can = type ? v.canPlayType(type) : ''; } catch (e) {}
    /* solo en PC: si no hay HLS nativo y la página trae hls.js, se usa como respaldo */
    if (!IS_TV && type === MIMES.m3u8 && !can && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
      try { PL.hls = new window.Hls(); PL.hls.loadSource(url); PL.hls.attachMedia(v); return; } catch (e2) { PL.hls = null; }
    }
    var src = document.createElement('source');
    src.setAttribute('src', url);
    if (type && can) { src.setAttribute('type', type); }
    src.addEventListener('error', function () { if (V === v) { onVid('error'); } }, false);
    v.appendChild(src);
    try { v.load(); } catch (e3) {}
  }
  /* OBLIGATORIO antes de cambiar de canal o película y al salir: libera el búfer del
     reproductor de la TV (sin esto las TVs antiguas se quedan sin memoria y se reinician). */
  function destruirReproductor() {
    if (PL && PL.tb) { try { PL.tb.cancel(); } catch (e) {} PL.tb = null; }
    if (PL && PL.hls) { try { PL.hls.destroy(); } catch (e0) {} PL.hls = null; }
    SUBS.cues = []; SUBS.i = 0; SUBS.on = -1; SUBS.emb = null; subShow('');
    var sbx = $('subBox'); if (sbx) { sbx.style.display = ''; }   /* «Desactivado» oculta la capa solo en ese video */
    if (!V) { return; }
    var v = V; V = null;
    try { v.pause(); } catch (e1) {}
    try { v.removeAttribute('src'); } catch (e2) {}
    while (v.firstChild) { v.removeChild(v.firstChild); }
    try { v.load(); } catch (e3) {}
    if (v.parentNode) { v.parentNode.removeChild(v); }
  }
  function plState(it, opts) {
    if (PL) { clearInterval(PL.wd); clearTimeout(PL.hudT); clearTimeout(PL.seekT); }
    PL = { it: it, series: opts.series || null, live: it.k === 'live', list: opts.list || null, idx: opts.idx || 0, from: opts.from,
      seq: (PL ? PL.seq : 0) + 1, hud: true, zone: 'bar', bf: 0, acc: 0, accN: 0, lastKeyAt: 0, tr: { got: false, audio: [], subs: [] } };
  }
  /* webOS 2: al abrir el reproductor se cortan las descargas pendientes (carátulas, lecturas de subtítulos)
     para que toda la red de la TV vaya al video */
  function w2FreeNet() {
    if (!esWebOS2) { return; }
    try { subsAbort(); } catch (e) {}
    try { imgCancel(); } catch (e1) {}
    try { if (window.stop) { window.stop(); W2STOPPED = true; } } catch (e2) {}
  }
  /* webOS 2: servicio de la app que corrige la cabecera de los .mkv (sin FFmpeg, el video pasa tal cual):
     el chip no ve pistas de subtítulos (no dibuja solos los «forzados») y encuentra el índice de saltos
     de los 4K que lo tienen al final del archivo (así no vuelve a 0:00). Si el servicio falla, va directo. */
  var FIX = { b: null, ok: false, busy: false, wait: [], port: 9198, no: false };
  function fixService(cb) {
    if (FIX.ok || FIX.no) { cb(FIX.ok); return; }
    FIX.wait.push(cb); if (FIX.busy) { return; }
    FIX.busy = true;
    var done = false;
    function end(ok, why) {
      if (done) { return; } done = true; FIX.busy = false; FIX.ok = ok;
      if (!ok) { FIX.no = true; if (FIX.b) { try { FIX.b.cancel(); } catch (e) {} FIX.b = null; } if (PL && PL.w2log) { PL.w2log.push('servicio ✗ ' + why); } }
      var w = FIX.wait; FIX.wait = []; for (var i = 0; i < w.length; i++) { w[i](ok); }
    }
    var tm = setTimeout(function () { end(false, 'no respondió'); }, 8000);
    /* la suscripción mantiene vivo el servicio mientras la app está abierta */
    FIX.b = luna('luna://com.yarcotv.app.service/proxy', { subscribe: true }, function (r) {
      if (done) { return; } clearTimeout(tm);
      if (r && r.returnValue && r.port) { FIX.port = r.port; }
      end(!!(r && r.returnValue), (r && r.errorText) || 'sin servicio');
      if (r && r.returnValue) { svcVerAsk(); }
    });
    if (!FIX.b) { clearTimeout(tm); end(false, 'sin servicio'); }
  }
  /* ¿sigue vivo el servicio? Si no responde en 3 s, esta sesión sigue sin él y el video se reabre en el mismo punto */
  function fixCheck(seq) {
    PL.fixPing = true;
    var x = new XMLHttpRequest(), done = false;
    function end(ok) {
      if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e) {}
      if (!PL || PL.seq !== seq) { return; }
      PL.fixPing = false;
      if (ok) { return; }
      FIX.ok = false; FIX.no = true; if (FIX.b) { try { FIX.b.cancel(); } catch (e2) {} FIX.b = null; }
      if (PL.w2log) { PL.w2log.push('servicio ✗ dejó de responder'); }
      reopen('servicio sin respuesta');
    }
    var tm = setTimeout(function () { end(false); }, 3000);
    try {
      x.onreadystatechange = function () { if (x.readyState === 4) { end(x.status === 200 && x.responseText === 'ok'); } };
      x.open('GET', 'http://127.0.0.1:' + FIX.port + '/ping', true); x.send(null);
    } catch (e3) { end(false); }
  }
  function fixWanted(u) { return esWebOS2 && !!PL && !PL.live && /\.mkv(\?|#|$)/i.test(String(u || '')); }
  function fixUrl(u) { return 'http://127.0.0.1:' + FIX.port + '/mkv?u=' + encodeURIComponent(u); }
  function fixGet(path, ms, cb) {
    var x = new XMLHttpRequest(), done = false;
    function end(o) { if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e) {} cb(o); }
    var tm = setTimeout(function () { end(null); }, ms);
    try {
      x.onreadystatechange = function () { if (x.readyState === 4) { var o = null; try { o = x.status === 200 ? JSON.parse(x.responseText) : null; } catch (e1) {} end(o); } };
      x.open('GET', 'http://127.0.0.1:' + FIX.port + path, true); x.send(null);
    } catch (e2) { end(null); }
  }
  /* webOS 2: archivos de más de 4 GB (o en los que un salto normal ya falló) se adelantan «por el servicio»:
     el video se vuelve a abrir empezando en el minuto pedido, sin que la TV tenga que saltar dentro del archivo */
  function ssKey(it) { return 'v4_ss_' + SRC + '_' + hKey(it); }
  /* webOS 2: el salto va por el servicio si el archivo es pesado, si ya volvió a 0:00 antes, o si todavía no se sabe
     (proveedor lento: la cabecera tarda). El servicio decide al final con /sspos. Un MKV liviano conocido salta normal. */
  function ssWanted() { return !!(PL && PL.fixOn !== false && FIX.ok && (!PL.fi || PL.fi.big || store.get(ssKey(PL.it), 0))); }
  /* webOS 2: ¿las películas y series se abren en el reproductor de la TV? (Ajustes › Reproductor de películas; por defecto sí) */
  function vodNative() { return esWebOS2 && store.get('v4_vodp', 'app') === 'tv'; }
  function vodTitle(it) {
    if (it.k !== 'ep') { return String(it.name || 'YarcoTV'); }
    var n = String(it.name || ''), sn = String(it.sname || '');
    if (n && sn && n.indexOf(sn) !== -1) { return n; }   /* la lista ya trae «Serie - S01E01 - ...» */
    return sn + ' T' + it.season + ':E' + it.num + (n && n !== sn ? ' · ' + n : '');
  }
  /* se abre el video directo en el reproductor de LG (como IPTV Smarters): adelanta en 4K sin volver a 0:00 y
     maneja sus propios idiomas y subtítulos. Si la TV no lo deja abrir, se usa el reproductor de la app. */
  function playVodTv(it, series, resume) {
    if (VODTV.busy) { return; }
    var h = histPos(it), at = resume && h && !h.done && h.pos > 30 ? h.pos : 0;
    VODTV.busy = true;
    toast('Abriendo en el reproductor de la TV...');
    w2System(vodUrl(it), vodTitle(it), function (ok, id) {
      VODTV.busy = false;
      if (ok) {
        if (h) { histSave(it, h.pos, h.dur); }   /* queda primero en «Continuar viendo» */
        toast((at ? 'Reproductor de la TV: ibas en ' + clock(at) + ' (adelanta con las flechas del control).' : 'Se abrió en el reproductor de la TV') + (id === 'com.webos.app.mediadiscovery' ? ' (Media Discovery)' : ''), at ? 8000 : 0);
        return;
      }
      toast('La TV no dejó abrir su reproductor: se abre en la app.', 5000);
      playVodApp(it, series, resume);
    });
  }
  var VODTV = { busy: false };
  function playVod(it, series, resume) {
    if (vodNative() && it && it.k !== 'live') { playVodTv(it, series, resume); return; }
    playVodApp(it, series, resume);
  }
  function playVodApp(it, series, resume) {
    w2FreeNet();
    var from = SCR === DETS ? 'det' : 'main';
    if (SCR === PLS && PL) { from = PL.from; }
    plState(it, { series: series, from: from });
    var h = histPos(it);
    PL.start = resume && h && !h.done && h.pos > 30 ? h.pos : 0;
    PL.urls = [vodUrl(it)];
    var inf = it.k === 'movie' ? INFO['v' + it.id] : null;
    subsPrepare(inf && inf.subs);
    showScreen(PLS);
    if (fixWanted(PL.urls[0]) && !FIX.no) {
      var pl0 = PL; spin(true, 'Preparando...');
      fixService(function (ok) {
        if (PL !== pl0 || SCR !== PLS) { return; }
        if (!ok) { plOpen(0, PL.start); return; }
        /* arranque sin esperar: el video se abre ya y los datos del archivo llegan en segundo plano (antes se esperaban
           hasta 40 s). Con «Continuar» se abre por el servicio desde el minuto guardado. */
        PL.fi = null; PL.ssOn = PL.start > 30 && ssWanted();
        plOpen(0, PL.start);   /* los datos del archivo se piden cuando ya hay imagen (started → fiLater): el servicio
                                  ya leyó la cabecera del mismo video y responde en seguida, sin otro pedido al proveedor */
      });
      return;
    }
    plOpen(0, PL.start);
  }
  function playLive(ch, list, idx) {
    if (SCR !== PLS) { w2FreeNet(); }
    var from = SCR === PLS && PL ? PL.from : 'main';
    if (!list) { list = [ch]; idx = 0; }
    plState(ch, { list: list, idx: idx || 0, from: from });
    var f = liveFormats(); PL.fmts = f;
    PL.urls = [liveUrl(ch, f[0]), liveUrl(ch, f[1])];
    subsPrepare(null);
    showScreen(PLS);
    plOpen(0, 0);
  }
  PLS.enter = function () { hudBuild(); hudShow(); };
  PLS.leave = function () { if (W2STOPPED) { W2STOPPED = false; setTimeout(imgReload, 50); } if (PL) { plSave(); clearInterval(PL.wd); clearTimeout(PL.hudT); clearTimeout(PL.seekT); } destruirReproductor(); SUBS.list = []; cls($('plMsg'), 'on', false); };
  function plExit() {
    var from = PL ? PL.from : 'main', it = PL && PL.it, PLsaved = PL;
    plSave();
    if (from === 'det' && DET.it) { showScreen(DETS); } else { showScreen(MAIN); }
    /* el canal que se estaba viendo queda marcado en la lista */
    if (it && it.k === 'live' && LIVE.ch && LIVE.list === (PLsaved && PLsaved.list)) { LIVE.ch.f = PLsaved.idx; LIVE.ch.first = -1; LIVE.ch.inner.innerHTML = ''; LIVE.ch.rows = {}; LIVE.ch.paint(); }
  }
  function plSave() {
    if (!PL || PL.live || !V || !PL.started) { return; }
    if (PL.w2back && vT() < 3) { return; }
    histSave(PL.it, vT(), vD() || V.duration || 0);
  }

  /* abrir la dirección n (en vivo: 0 = formato preferido, 1 = el otro) */
  function plOpen(n, at, alt) {
    var seq = ++PL.seq;
    /* webOS 2: cada intento es una dirección + con o sin type/mediaOption */
    if (!alt) { PL.sniffed = false; PL.w2tried = {}; PL.w2orig = PL.urls[n]; PL.w2code = 0; PL.w2log = []; PL.w2st = null; PL.w2sts = {}; PL.w2httpsDead = false; PL.w2chk = false; alt = { u: PL.urls[n], typed: false }; }
    PL.w2last = false; PL.openAt0 = now();
    PL.w2att = alt; PL.w2url = alt.u; PL.w2tried[alt.u + '|' + (alt.typed ? 1 : 0)] = true;
    PL.ui = n; PL.started = false; PL.seekTo = at || 0; PL.seekDone = !at; PL.openAt = now(); PL.c0 = -1; PL.gotMeta = false;
    PL.stalls = PL.stalls || 0; PL.tasked = false; PL.userPause = false; PL.metaRead = false; PL.html = { audio: [], subs: [] };
    cls($('plMsg'), 'on', false); spin(true, PL.live ? 'Abriendo el canal...' : 'Cargando...');
    var v = vidNew();
    setTimeout(function () {
      if (!PL || PL.seq !== seq || V !== v) { return; }
      if (!esWebOS2) {
        PL.fixOn = !!(W3SVC && FIX.ok && !PL.live && /\.mkv(\?|#|$)/i.test(String(PL.urls[n] || '')));
        PL.w2url = PL.urls[n];
        vidSource(v, PL.fixOn ? fixUrl(PL.urls[n]) : PL.urls[n]); vPlay(); return;
      }
      /* webOS 2: arranque directo, sin consultas previas: la dirección tal cual, sin type (salvo el intento con mediaOption) */
      PL.w2final = PL.w2url;
      /* «.mkv» que por dentro es MP4 (algunas listas): se abre como MP4, sin el servicio */
      PL.realMime = !PL.live && fmtGet(PL.w2url) === 'mp4' ? MIMES.mp4 : '';
      if (PL.realMime && !alt.typed && !PL.w2tried[alt.u + '|2']) { alt.mp4 = true; PL.w2tried[alt.u + '|2'] = true; }   /* 1.º como MP4 normal; luego con el reproductor de LG */
      PL.fixOn = !PL.realMime && !alt.typed && !alt.noFix && FIX.ok && fixWanted(PL.w2url);
      PL.toff = 0; PL.ssAt = 0; PL.ssRebase = false; PL.ssCap = false; PL.ssSent = -1; PL.ssFlowAt = 0; PL.ssStat = false; PL.ssPollAt = 0; PL.lastBE = 0;
      if (PL.fixOn && PL.ssOn && PL.seekTo > 1) {
        /* empieza en el minuto pedido: se pregunta al servicio el punto exacto y se abre desde ahí */
        var want = PL.seekTo;
        fixGet('/sspos?u=' + encodeURIComponent(PL.w2url) + '&t=' + Math.floor(want), 60000, function (sp) {
          if (!PL || PL.seq !== seq || V !== v) { return; }
          if (!sp || !sp.ok) { w2Next('sin punto de salto'); return; }   /* se reintenta desde el mismo punto (nunca desde 0:00) */
          PL.ssAt = sp.at || 0; PL.ssDur = sp.dur || PL.ssDur || 0; PL.seekDone = true; PL.ssRebase = !!sp.rebase; PL.ssCap = !!sp.cap;
          vidSource(v, fixUrl(PL.w2url) + '&t=' + Math.floor(want), 'none'); vPlay();
        });
        return;
      }
      vidSource(v, PL.fixOn ? fixUrl(PL.w2url) : PL.w2url, alt.mp4 ? 'mp4' : alt.typed ? 'opt' : 'none'); vPlay();
    }, 120);
    clearInterval(PL.wd);
    PL.wd = setInterval(function () { watch(seq); }, 1000);
    hudPaint();
  }
  /* ---------- webOS 2: redirecciones, https → http, .ts → .m3u8 y diagnóstico ---------- */
  function w2Resolve(url, cb) {
    var x = new XMLHttpRequest(), done = false;
    function end(u) { if (done) { return; } done = true; clearTimeout(tm); try { x.abort(); } catch (e) {} cb(u && /^https?:\/\//i.test(u) ? u : url); }
    var tm = setTimeout(function () { if (PL) { PL.w2st = -1; PL.w2sts[/^https/i.test(url) ? 'https' : 'http'] = -1; } end(url); }, 3500);   /* -1: el servidor no respondió */
    try {
      x.open('GET', url, true);
      x.setRequestHeader('Range', 'bytes=0-1');
      x.onreadystatechange = function () {   /* basta con las cabeceras */
        if (done) { return; }   /* al cortar la petición llega un estado 0 que no cuenta */
        if (x.readyState >= 2) { if (PL) { PL.w2st = x.status || 0; PL.w2sts[/^https/i.test(url) ? 'https' : 'http'] = PL.w2st; PL.w2redir = !!(x.responseURL && x.responseURL !== url); } end(x.responseURL || url); }
      };
      x.send(null);
    } catch (e) { end(url); }
  }
  /* formato real de un archivo según sus primeros bytes (se recuerda en la TV) */
  var FMTS = null;
  function fmtKey(u) { return String(u || '').split('?')[0].replace(/^https?:\/\/[^\/]+/i, ''); }
  function fmtGet(u) { if (!FMTS) { FMTS = store.get('v4_fmt', {}) || {}; } var f = FMTS[fmtKey(u)]; return f == null ? null : f; }
  function fmtSet(u, f) {
    fmtGet(u); FMTS[fmtKey(u)] = f;
    var k = Object.keys(FMTS); if (k.length > 300) { delete FMTS[k[0]]; }
    store.set('v4_fmt', FMTS);
  }
  /* 1) si el servicio de la TV está activo, él lee el archivo (sin límites de seguridad del navegador);
     2) si no, se pide el inicio SIN cabecera Range (una petición simple que la TV no bloquea) y se corta a los 16 bytes */
  function fmtSniff(url, cb) {
    var done = false, x = null, tm = setTimeout(function () { end(''); }, 9000);
    function end(f) { if (done) { return; } done = true; clearTimeout(tm); if (x) { try { x.abort(); } catch (e) {} } cb(f); }
    function bytes(t) {
      var b = [], i; t = String(t || '');
      for (i = 0; i < t.length && i < 16; i++) { b.push(t.charCodeAt(i) & 0xFF); }
      if (b.length < 8) { return null; }
      if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) { return 'mp4'; }   /* «ftyp» */
      if (b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) { return 'mkv'; }
      return b[0] === 0x47 ? 'ts' : '';
    }
    function direct() {
      if (done) { return; }
      try {
        x = new XMLHttpRequest();
        x.open('GET', url, true);
        try { x.overrideMimeType('text/plain; charset=x-user-defined'); } catch (e0) {}
        x.onreadystatechange = function () {
          if (done || x.readyState < 3) { return; }
          if (x.status >= 400) { end(''); return; }
          var f = null; try { f = bytes(x.responseText); } catch (e1) {}
          if (f != null) { end(f); } else if (x.readyState === 4) { end(''); }
        };
        x.send(null);
      } catch (e) { end(''); }
    }
    if (FIX.ok && FIX.port) {
      fixGet('/mkvinfo?u=' + encodeURIComponent(url), 6000, function (fi) {
        if (done) { return; }
        if (fi && fi.ok && fi.mime === 'video/mp4') { end('mp4'); return; }
        if (fi && fi.ok && !/no es MKV/.test(fi.nota || '') && fi.size) { end('mkv'); return; }
        direct();
      });
      return;
    }
    direct();
  }
  /* la siguiente dirección a probar si el <video> falla */
  function w2Alt(skipSame) {
    var A = [], u = PL.w2final || PL.w2url || '', o = PL.w2orig || '', i, cur = PL.w2att || { u: u, typed: true };
    function add(x) { if (x) { A.push({ u: x, typed: false }); } }
    if (/^https:\/\//i.test(u)) { add(u.replace(/^https:/i, 'http:')); }   /* 2) http en vez de https */
    if (/^https:\/\//i.test(o)) { add(o.replace(/^https:/i, 'http:')); }
    if (PL.live) {   /* 3) canales: .ts → .m3u8, o .m3u8 en rutas /live/ sin extensión */
      var bases = [o, u];
      for (i = 0; i < bases.length; i++) {
        var b = bases[i].replace(/^https:/i, 'http:');
        if (/\.ts(\?|$)/i.test(b)) { add(b.replace(/\.ts(\?|$)/i, '.m3u8$1')); }
        else if (/\/live\//i.test(b) && !/\.[a-z0-9]{2,4}(\?|$)/i.test(b)) { add(b.replace(/(\?|$)/, '.m3u8$1')); }
      }
    }
    if (!PL.live) {   /* 4) películas y series .mkv: el panel Xtream a veces sirve el mismo título en .mp4 */
      var mb = [o, u];
      for (i = 0; i < mb.length; i++) { var b2 = mb[i].replace(/^https:/i, 'http:'); if (/\.mkv(\?|$)/i.test(b2)) { add(b2.replace(/\.mkv(\?|$)/i, '.mp4$1')); } }
    }
    /* 5) por último, la dirección original con el reproductor de LG forzado (type con mediaOption) */
    A.push({ u: PL.w2httpsDead ? o.replace(/^https:/i, 'http:') : o, typed: true });
    for (i = 0; i < A.length; i++) {
      if (PL.w2httpsDead && /^https:/i.test(A[i].u)) { continue; }   /* https ya se colgó una vez: no se insiste */
      if (!PL.w2tried[A[i].u + '|' + (A[i].typed ? 1 : 0)]) { return A[i]; }
    }
    return null;
  }
  /* anota cómo terminó el intento actual y pasa al siguiente; devuelve false si no quedan */
  function w2Next(why, skipSame) {
    var a = PL.w2att || {}, nx;
    /* el primer fallo de un «.mkv»: se miran sus primeros bytes; si en realidad es MP4 se abre como MP4 */
    if (!PL.started && !PL.live && !PL.sniffed && /\.mkv(\?|$)/i.test(PL.w2orig || '') && fmtGet(PL.w2orig) == null) {
      PL.sniffed = true; PL.w2log.push((PL.fixOn ? 'servicio' : 'directo') + ' ✗ ' + why);
      var sq = PL.seq, o = PL.w2orig;
      spin(true, 'Probando otra forma de abrir el video...');
      fmtSniff(o, function (f) {
        if (!PL || PL.seq !== sq) { return; }
        if (f) { fmtSet(o, f); }
        if (f === 'mp4') { PL.w2log.push('el archivo .mkv es MP4 por dentro'); PL.fixOn = false; plOpen(PL.ui, PL.seekTo, { u: o, typed: false, noFix: true }); return; }
        if (!w2Next(why, skipSame)) { PL.w2last = true; }
      });
      return true;
    }
    /* salto por el servicio que no llegó: se reintenta desde el mismo punto. Nunca se pasa al video directo,
       que en estos archivos empieza en 0:00 */
    if (PL.fixOn && !PL.started && PL.ssOn && PL.seekTo > 1) {
      PL.w2log.push('salto por el servicio ✗ ' + why);
      if ((PL.ssTry || 0) < 2) { PL.ssTry = (PL.ssTry || 0) + 1; plOpen(PL.ui, PL.seekTo); spin(true, '', true); return true; }
      var at = PL.seekTo; PL.ssTry = 0; clearInterval(PL.wd); destruirReproductor(); spin(false);
      msg('No se pudo adelantar', 'El proveedor no envió el video desde ' + clock(at) + '. Tu punto quedó guardado en «Continuar viendo». Puede ser que el proveedor esté lento en este momento.',
        [{ t: 'Reintentar', ok: function () { PL.stalls = 0; plOpen(PL.ui, at); } }, { t: 'Volver', ok: plExit }]);
      return true;
    }
    if (PL.fixOn && !PL.started) {
      PL.fixOn = false; PL.w2log.push('servicio ✗ ' + why);
      spin(true, 'Probando otra forma de abrir el video...');
      plOpen(PL.ui, PL.seekTo, { u: a.u || PL.w2url, typed: false, noFix: true });
      return true;
    }
    var fu = PL.w2final || a.u || '', ex = /\.([a-z0-9]{2,4})(\?|$)/i.exec(fu.split('?')[0] + '?');
    PL.w2log.push((/^https/i.test(fu) ? 'https' : 'http') + ' ' + (ex ? '.' + ex[1].toLowerCase() : '') + (a.typed ? ' +type' : '') + ' ✗ ' + why + (PL.w2st != null && PL.w2st > 0 ? ' (HTTP ' + PL.w2st + ')' : ''));
    nx = w2Alt(skipSame);
    if (!nx) { PL.w2last = true; return false; }   /* era el último intento: se deja seguir hasta el límite normal */
    spin(true, 'Probando otra forma de abrir el video... (' + (PL.w2log.length + 1) + ')');
    plOpen(PL.ui, PL.seekTo, nx);
    return true;
  }
  /* diagnóstico para el cartel: protocolo, formato, estados del <video>, respuesta HTTP e intentos */
  function w2Info() {
    var u = PL.w2final || PL.w2url || '', m = /\.([a-z0-9]{2,4})(\?|#|$)/i.exec(u.split('?')[0] + '?'), rs = V ? V.readyState : '-', ns = V ? V.networkState : '-';
    function hd(st) { return st == null ? 'sin consultar' : st === -1 ? 'sin respuesta' : st === 0 ? 'error de red (posible SSL o bloqueo)' : String(st) + (st === 403 ? ' (el servidor bloquea la TV)' : st === 404 ? ' (no existe)' : ''); }
    var S = PL.w2sts || {}, hs = S.http != null && S.https != null ? 'http → ' + hd(S.http) + ', https → ' + hd(S.https) : S.http != null ? hd(S.http) : hd(S.https != null ? S.https : PL.w2st);
    return 'Diagnóstico: ' + (/^https/i.test(u) ? 'https' : 'http') + ', formato ' + (m ? '.' + m[1].toLowerCase() : 'sin extensión') +
      ', readyState ' + rs + ', networkState ' + ns + ', HTTP ' + hs + (PL.w2redir ? ' (con redirección)' : '') +
      (PL.w2code ? ', código del video ' + PL.w2code : '') + (PL.w2log && PL.w2log.length ? '. Intentos: ' + PL.w2log.join(' · ') : '') + '.';
  }
  function w2Diag(code) {
    if (!code && PL && PL.w2st === 0) { code = 2; }   /* la TV ni siquiera pudo conectarse */
    if (!code && PL && PL.w2st >= 400) { return 'el proveedor respondió con el error HTTP ' + PL.w2st; }
    return code === 2 ? 'Error 2: problema de red o del certificado SSL (https) del proveedor' :
      code === 3 ? 'Error 3: códec no compatible con esta TV (por ejemplo HEVC/H.265 o audio AC3)' :
      code === 4 ? 'Error 4: formato no reconocido por esta TV' :
      code === 1 ? 'Error 1: la carga se interrumpió' : 'la TV no dio un código de error';
  }
  /* webOS 2 por el servicio: ¿siguen llegando datos del proveedor? (cada 5 s; PL.ssFlowAt = última vez que llegaron) */
  function flowPoll(seq, t) {
    if (t - PL.ssPollAt < 5000) { return; }
    PL.ssPollAt = t;
    fixGet('/ssstat?u=' + encodeURIComponent(PL.w2url), 4000, function (r) {
      if (!PL || PL.seq !== seq || !r || !r.ok) { return; }
      if (r.sent > PL.ssSent) { if (PL.ssSent >= 0) { PL.ssFlowAt = now(); } PL.ssSent = r.sent; }
      PL.ssStat = true; if (!PL.ssFlowAt) { PL.ssFlowAt = now(); }
    });
  }
  function bufEnd() { try { var b = V && V.buffered; return b && b.length ? b.end(b.length - 1) : 0; } catch (e) { return 0; } }
  /* segundos ya cargados por delante del punto actual */
  function bufAhead() {
    if (!V) { return 0; }
    try { var b = V.buffered, c = V.currentTime || 0; for (var i = 0; b && i < b.length; i++) { if (b.start(i) <= c + 0.5 && b.end(i) > c) { return b.end(i) - c; } } } catch (e) {}
    return 0;
  }
  /* minuto y duración de la película. Fuera del salto por el servicio (webOS 2) es lo mismo que el <video> */
  function vT() {
    if (esWebOS2 && PL && PL.ssOn && !PL.started && PL.seekTo > 0) { return PL.seekTo; }   /* salto por el servicio cargando: el punto pedido */
    return (V ? V.currentTime || 0 : 0) + (PL && PL.toff || 0);
  }
  function vD() { if (PL && PL.ssOn && PL.fi && PL.fi.dur) { return PL.fi.dur; } if (PL && PL.ssAt > 0 && PL.ssDur) { return PL.ssDur; } return V && V.duration && isFinite(V.duration) ? V.duration : 0; }
  function vPlay() { if (!V) { return; } try { var p = V.play(); if (p && p['catch']) { p['catch'](function () {}); } } catch (e) {} }
  function spin(on, txt, pct) {
    cls($('plSpin'), 'hide', !on); if (txt != null) { $('plSpinTx').innerHTML = esc(txt); }
    if (on && pct) { if (!SPT) { SPP = 0; SPS = now(); spinPct(); SPT = setInterval(spinPct, 200); } return; }
    if (SPT) { clearInterval(SPT); SPT = 0; } $('plSpP').innerHTML = '';
  }
  /* porcentaje dentro del círculo al adelantar (solo se muestra, no cambia cómo carga): hasta 40 % mientras
     responde, luego según los segundos ya cargados desde el punto elegido; nunca baja */
  var SPT = 0, SPP = 0, SPS = 0;
  function spinPct() {
    var p = Math.min(40, (now() - SPS) / 100), b = 0, i, r, ct;
    try {
      if (V && V.readyState >= 1) {
        r = V.buffered; ct = V.currentTime;
        for (i = 0; i < r.length; i++) { if (r.start(i) <= ct + 0.5 && r.end(i) >= ct) { b = r.end(i) - ct; } }
        p = Math.max(p, 40 + Math.min(59, b * 15));
      }
      if (V && V.readyState >= 3) { p = 99; }
    } catch (e) {}
    SPP = Math.max(SPP, Math.floor(p)); $('plSpP').innerHTML = SPP + '%';
  }

  function onVid(n) {
    if (!PL) { return; }
    if (n === 'loadedmetadata' && !PL.metaRead) { PL.metaRead = true; htmlTracks(); watchTracks(); }
    if (n === 'playing' && PL.metaRead) { htmlTracks(); }   /* la TV puede tardar en anunciar subtítulos internos */
    if (n === 'canplaythrough') { PL.w2ct = true; }
    if (n === 'seeked' || n === 'playing') { PL.isSeeking = false; }
    if (n === 'seeked' && esWebOS2 && PL.w2pre != null) { w2SeekCheck(); }
    if (n === 'seeked' && PL.w2resume) { PL.w2resume = false; clearTimeout(PL.w2rt); if (!PL.userPause) { vPlay(); } }
    /* el atasco se da por terminado solo cuando la imagen avanza de verdad */
    if (n === 'playing' || (n === 'timeupdate' && PL.w2stall && V && V.currentTime > PL.w2stallC + 0.25)) { PL.w2stall = 0; }
    if ((n === 'waiting' || n === 'stalled') && esWebOS2 && PL.started && !PL.w2stall) { PL.w2stall = now(); PL.w2stallC = V ? V.currentTime || 0 : 0; }
    if (n === 'loadedmetadata' || n === 'canplay') {
      PL.gotMeta = true;
      if (!PL.seekDone && PL.seekTo > 0) {
        PL.seekDone = true;
        var dd = V.duration && isFinite(V.duration) ? V.duration : 0;
        PL.isSeeking = true;
        try { V.currentTime = dd ? Math.min(PL.seekTo, Math.max(0, dd - 5)) : PL.seekTo; } catch (e) { PL.seekDone = false; PL.isSeeking = false; }
      }
      hudPaint();
    } else if (n === 'playing') { if (PL.started) { spin(false); } hudPaint(); }
    else if (n === 'waiting') { if (PL.started && !PL.seeking) { spin(true, '', true); } }
    else if (n === 'pause' || n === 'play') { hudPaint(); }
    else if (n === 'timeupdate') {
      /* esWebOS2: la barra se repinta como máximo una vez por segundo para no robarle CPU al video */
      if (PL.hud && (!esWebOS2 || now() - (PL.barAt || 0) >= 1000)) { PL.barAt = now(); barPaint(); }
      subTick();
    }
    else if (n === 'ended') { plEnded(); }
    else if (n === 'error') {
      var code = V && V.error ? V.error.code : 0;
      if (!PL.started && esWebOS2) {
        PL.w2code = code || PL.w2code || 0;
        if (w2Next(code ? 'error ' + code : 'error sin código')) { return; }
        openFailed(w2Diag(PL.w2code)); return;
      }
      if (!PL.started) { openFailed('la TV no pudo abrir el video (código ' + code + ')'); }
      else { reopen('error ' + code); }
    }
  }
  /* webOS 2: si al adelantar la TV dejó el video en 0:00 (archivos pesados, 4K), se bloquean los saltos,
     se vuelve al punto donde estaba y se guarda ese punto para no perder el progreso */
  function w2SeekCheck() {
    if (!PL || !V || PL.w2pre == null) { return; }
    var pre = PL.w2pre, goal = PL.w2goal || 0, c = V.currentTime || 0;
    PL.w2pre = null;
    if (c < 3 && goal > 10 && Math.abs(goal - c) > 10 && ssFallback(pre, goal)) { return; }
    if (c < 3 && goal > 10 && Math.abs(goal - c) > 10) {
      PL.w2noSeek = true; PL.seeking = false; PL.isSeeking = false;
      w2NoSeekMsg();
      if (pre > 3) { histSave(PL.it, pre, V.duration || 0); PL.w2back = true; try { V.currentTime = pre; } catch (e) {} }
    }
  }
  /* cada segundo: ¿la imagen avanza? */
  function watch(seq) {
    if (!PL || PL.seq !== seq || !V) { return; }
    var t = now(), c = V.currentTime || 0;
    if (!PL.started) {
      var el2 = t - PL.openAt;
      /* salto por el servicio con proveedor lento: mientras sigan llegando datos se espera (hasta 4 min) en vez de
         cortar y volver a pedir, que haría perder lo ya descargado */
      var ssW = esWebOS2 && PL.fixOn && PL.ssAt > 0, flowing = ssW && PL.ssStat && t - PL.ssFlowAt < 20000 && el2 < 240000;
      if (ssW && el2 > 10000) { flowPoll(seq, t); }
      if (V.paused && !PL.userPause && !PL.w2wait && V.readyState >= 2 && el2 > 1500) { vPlay(); }
      if (!V.paused && V.readyState >= 2) {
        if (PL.c0 < 0) { PL.c0 = c; }
        else if (c > PL.c0 + 0.4) { started(); return; }
      }
      /* webOS 2: 20 s sin imagen con otra forma pendiente (https → http, .m3u8): se prueba esa */
      if (esWebOS2 && V.networkState === 3 && !PL.w2last && el2 > 800) { if (w2Next('sin fuente (networkState 3)')) { return; } }
      if (esWebOS2 && V.readyState === 0 && !PL.w2last) {
        var fu = PL.w2final || PL.w2url || '';
        /* certificado que la TV no acepta: el <video> se cuelga sin error. 4 s desde que se abrió */
        if (/^https:\/\//i.test(fu) && t - PL.openAt0 > 4000) { PL.w2httpsDead = true; if (w2Next('https sin respuesta en 4 s', true)) { return; } }
        else if (el2 > (PL.fixOn ? 60000 : 10000) && !flowing) { if (w2Next('sin respuesta en ' + (PL.fixOn ? 60 : 10) + ' s')) { return; } }   /* proveedor lento: 10 s antes de cambiar (por el servicio, 60 s: las 4K tardan en responder) */
      }
      if (el2 > 8000) { spin(true, '');   /* en la TV solo el círculo; la demora queda en la consola del desarrollador */
        if (!PL.slowLog || t - PL.slowLog > 5000) { PL.slowLog = t; try { console.log('[YarcoTV] ' + (PL.live ? 'el canal' : 'el proveedor') + ' tarda: ' + Math.round(el2 / 1000) + ' s' + (ssW && PL.ssSent > 0 ? ', ' + (PL.ssSent / 1048576).toFixed(1) + ' MB recibidos' : '')); } catch (eL) {} } }
      var lim = PL.live ? 20000 : 75000;
      if (ssW && el2 > lim && !flowing) { if (w2Next('sin imagen en ' + Math.round(el2 / 1000) + ' s')) { return; } }
      if (ssW) { return; }
      if (el2 > lim) { openFailed((esWebOS2 && PL.w2code ? w2Diag(PL.w2code) + '; ' : '') + (PL.gotMeta ? 'la TV recibió el video pero la imagen no empezó' : 'el proveedor no envió el video en ' + Math.round(el2 / 1000) + ' s')); }
      return;
    }
    /* 'ended' que se ignoró por dudoso: si el video de verdad terminó y no avanza, se sigue */
    if (PL.endSusp && V.ended && !PL.isSeeking && t - PL.endSusp > 6000) { PL.endSusp = 0; plEnded(true); return; }
    /* esWebOS2: en 'waiting'/'stalled' más de 3 s con datos ya cargados por delante, se reanuda sin recargar */
    if (esWebOS2 && PL.w2stall && t - PL.w2stall > 3000 && !PL.userPause && !PL.w2resume) {
      if (bufAhead() > 0.5) { PL.w2stall = t; PL.w2kicks = (PL.w2kicks || 0) + 1; vPlay(); }
    }
    if (PL.seeking && esWebOS2 && PL.w2pre != null && !V.seeking && t - PL.seekAt > 1500) { w2SeekCheck(); }
    if (PL.w2guard) {
      var gd = PL.w2guard;
      if (t > gd.until) { PL.w2guard = null; }
      else if (c < 3 && gd.goal > 10 && !V.seeking && ssFallback(gd.pre, gd.goal)) { return; }
    }
    if (PL.seeking) {
      if (Math.abs(c - PL.seekGoal) < 30 && c !== PL.seekC0 && !V.paused) { PL.seeking = false; spin(false); }
      else if (t - PL.seekAt > 300) { spin(true, '', true); }   /* el círculo con % aparece casi enseguida (antes a los 2 s, con texto) */
      if (t - PL.seekAt > 25000) { PL.seeking = false; reopen('salto trabado'); }
      return;
    }
    if (!V.paused && !PL.userPause) {
      if (c !== PL.lastC) { PL.lastC = c; PL.lastAt = t; if (PL.stalls && t - PL.okAt > 120000) { PL.stalls = 0; } }
      /* webOS 2 por el servicio, trabado: mientras sigan llegando datos se espera (en 4K cada bloque pesa varios MB y con
         un proveedor lento tarda en completarse); se reabre solo si pasan 30 s sin recibir nada */
      else if (esWebOS2 && PL.fixOn && !PL.live && (flowPoll(seq, t), PL.ssStat)) { if (t - PL.ssFlowAt > 30000 && t - PL.lastAt > 25000) { reopen('sin datos del proveedor'); return; } }
      else if (t - PL.lastAt > (PL.live ? 15000 : 25000)) { reopen('sin avance'); return; }
      /* webOS 2: video por el servicio trabado 8 s sin nada cargado: si el servicio ya no responde, se sigue directo */
      else if (PL.fixOn && t - PL.lastAt > 8000 && bufAhead() < 0.5 && !PL.fixPing) { fixCheck(seq); }
    }
    if (!PL.live && t - (PL.savedAt || 0) > 15000) { PL.savedAt = t; plSave(); }
  }
  function started() {
    subGuard();
    if (PL.ssAt > 0) { PL.toff = PL.ssRebase || (V.currentTime || 0) < PL.ssAt / 2 ? PL.ssAt : 0; }
    if (esWebOS2 && PL.fixOn && !PL.fi && !PL.live) { fiLater(PL); }
    PL.started = true; PL.ssTry = 0; PL.lastC = V.currentTime; PL.lastAt = now(); PL.okAt = now();
    spin(false); hudPaint(); hudLater();
    if (PL.subX && PL.subX.how === 'ext') { subUse(PL.subX.k); }
    if (PL.subX && PL.subX.how === 'emb') { subEmb(PL.subX, true); }
    /* segunda y tercera revisión: la TV puede anunciar tarde sus pistas de subtítulos */
    (function (sq) {
      setTimeout(function () { if (PL && PL.seq === sq) { htmlTracks(); } }, 3000);
      setTimeout(function () { if (PL && PL.seq === sq) { htmlTracks(); } }, 8000);
    }(PL.seq));
    if (PL.live && PL.fmts) { store.set('v4_liveauto_' + SRC, PL.fmts[PL.ui]); }
    /* recién ahora se pregunta a la TV por idiomas y subtítulos */
    var seq = PL.seq;
    setTimeout(function () { if (PL && PL.seq === seq && PL.started) { tracksAsk(); } }, 2500);
  }
  /* webOS 2: «Abrir en Reproductor de la TV». Se guarda el punto, se pausa y se libera el <video> de la app
     y se abre el reproductor del sistema de LG (permite adelantar en 4K y cambiar o apagar sus subtítulos). */
  function w2OpenSystem() {
    if (!PL || PL.live) { return; }
    var url = PL.w2final || PL.w2url || PL.urls[PL.ui], title = String(PL.it && PL.it.name || 'YarcoTV'), at = vT();
    plSave();
    destruirReproductor();
    spin(true, 'Abriendo el reproductor de la TV...');
    var go = function (ok) {
      if (!PL) { return; }
      if (ok) { spin(false); plExit(); return; }
      toast('No se pudo abrir el reproductor de la TV.', 5000);
      plOpen(PL.ui, at);
    };
    try {
      if (WEBOS && WEBOS.service && WEBOS.service.request && typeof PalmServiceBridge !== 'undefined') {
        WEBOS.service.request('luna://com.webos.applicationManager', { method: 'launch',
          parameters: { id: 'com.webos.app.photovideo', params: { target: url, title: title } },
          onSuccess: function () { go(true); }, onFailure: function () { go(false); } });
        return;
      }
    } catch (e) {}
    luna('luna://com.webos.applicationManager/launch', { id: 'com.webos.app.photovideo', params: { target: url, title: title } }, function (r) { go(!!(r && r.returnValue)); });
  }
  /* webOS 2: el reproductor de videos de la TV (abre MKV con los códecs del sistema) */
  function w2System(url, title, cb) {
    var apps = ['com.webos.app.photovideo', 'com.webos.app.mediadiscovery'], i = 0;
    (function next() {
      if (i >= apps.length) { cb(false); return; }
      var id = apps[i++], p = { id: id, params: { target: url, title: title, payload: [{ fullPath: url, mediaType: 'VIDEO', fileName: title }] } };
      try {
        if (WEBOS && WEBOS.service && WEBOS.service.request && typeof PalmServiceBridge !== 'undefined') {
          WEBOS.service.request('luna://com.webos.applicationManager', { method: 'launch', parameters: p,
            onSuccess: function () { cb(true, id); }, onFailure: function () { next(); } });
          return;
        }
      } catch (e) {}
      luna('luna://com.webos.applicationManager/launch', p, function (r) { if (r && r.returnValue) { cb(true, id); } else { next(); } });
    }());
  }
  /* qué se sabe del MKV (leído de su cabecera): ¿H.265? ¿audio que la TV no decodifica? */
  function w2CodecNote() {
    var mk = PL && PL.it ? store.get('v4_sp_' + SRC + '_' + hKey(PL.it) + '_mk', null) : null, v = mk && mk.v || '', a = mk && mk.a || '', bits = [];
    if (/HEVC|MPEGH/i.test(v)) { bits.push('el video está en H.265/HEVC'); }
    else if (/AV1|VP9/i.test(v)) { bits.push('el video está en ' + v.replace(/^V_/, '')); }
    if (/DTS|TRUEHD|E?AC3/i.test(a)) { bits.push('el audio es ' + a.replace(/A_/g, '').replace(/,/g, '/')); }
    if (bits.length) { return ' Este archivo: ' + bits.join(' y ') + ' (' + (v || '?').replace(/^V_/, '') + '); el navegador de las TVs LG 2015 no reproduce eso, el reproductor de la TV quizá sí.'; }
    return mk && v ? ' Video del archivo: ' + v.replace(/^V_/, '') + '.' : ' Si la película está en H.265/HEVC, el navegador de las TVs LG 2015 no la reproduce.';
  }
  function openFailed(why) {
    if (!PL) { return; }
    clearInterval(PL.wd);
    if (esWebOS2 && !PL.w2chk && PL.w2orig) {   /* solo ahora se consulta al servidor, para el diagnóstico */
      PL.w2chk = true; var sq = PL.seq; spin(true, 'Revisando el enlace...');
      w2Resolve(PL.w2httpsDead ? PL.w2orig.replace(/^https:/i, 'http:') : PL.w2orig, function () {
        if (!PL || PL.seq !== sq) { return; }
        /* MKV: se lee su cabecera para decir qué códec trae (H.265, AC3, DTS...) */
        if (!PL.live && /\.mkv(\?|$)/i.test(PL.w2orig) && !store.get('v4_sp_' + SRC + '_' + hKey(PL.it) + '_mk', null)) {
          var k = 'v4_sp_' + SRC + '_' + hKey(PL.it); delete SPROBE[k]; store.del(k);
          subsProbe(PL.it, function () { if (PL && PL.seq === sq) { openFailed(PL.w2st >= 400 ? 'el proveedor respondió con el error HTTP ' + PL.w2st : why); } });
          return;
        }
        openFailed(PL.w2st >= 400 ? 'el proveedor respondió con el error HTTP ' + PL.w2st : why);
      });
      return;
    }
    if (PL.live && PL.ui === 0 && PL.urls[1]) { var keep = PL.w2log; plOpen(1, 0); if (esWebOS2 && keep) { PL.w2log = keep.concat(['(otro formato)']); } spin(true, 'Probando el canal en otro formato...'); return; }
    var diag = esWebOS2 && PL.w2log ? ' ' + w2Info() : '';   /* se lee antes de soltar el <video> */
    var sysUrl = esWebOS2 && !PL.live && /\.mkv(\?|$)/i.test(PL.w2orig || '') ? (PL.w2final && /\.mkv/i.test(PL.w2final) ? PL.w2final : PL.w2orig).replace(/^https:/i, PL.w2httpsDead ? 'http:' : 'https:') : '';
    destruirReproductor(); spin(false);
    if (sysUrl) {   /* último recurso en webOS 2: el MKV se abre en el reproductor de la TV */
      var title = PL.it.k === 'ep' ? (PL.it.sname || '') + ' T' + PL.it.season + ':E' + PL.it.num : PL.it.name, open = function () {
        plSave();
        w2System(sysUrl, title, function (ok, id) {
          if (!PL) { return; }
          if (ok) { toast('Se abrió en el reproductor de la TV' + (id === 'com.webos.app.mediadiscovery' ? ' (Media Discovery)' : '') + '.'); }
          else { toast('La TV no dejó abrir su reproductor.'); }
        });
      };
      var show = function () {
        msg('Este MKV no abre en la app', 'El navegador de esta TV no pudo abrir este MKV, así que se abre en el reproductor de la TV.' + w2CodecNote() + diag,
          [{ t: 'Abrir en el reproductor de la TV', ok: function () { open(); show(); } }, { t: 'Reintentar aquí', ok: function () { PL.stalls = 0; plOpen(0, PL.resumeAt || PL.seekTo || 0); } }, { t: 'Volver', ok: plExit }]);
      };
      show(); open();
      return;
    }
    msg(PL.live ? 'Este canal no abrió' : 'No se pudo reproducir', 'Motivo: ' + why + '.' + (diag || ' Puede ser que el proveedor esté lento o caído en este momento.'),
      [{ t: 'Reintentar', ok: function () { PL.stalls = 0; plOpen(PL.live ? 0 : 0, PL.resumeAt || PL.seekTo || 0); } }, { t: 'Volver', ok: plExit }]);
  }
  function reopen(why) {
    if (PL) { PL.reLog = (PL.reLog || []).concat([why + ' en ' + clock(vT())]).slice(-5); }
    if (!PL) { return; }
    PL.stalls++;
    var at = PL.live ? 0 : (V ? vT() : 0) || PL.seekTo;
    if (PL.stalls > 3) { PL.resumeAt = at; openFailed('el video se cortó varias veces (' + why + ')'); return; }
    plSave(); plOpen(PL.live ? PL.ui : 0, at);
    spin(true, 'Reconectando...');
  }
  function plEnded(force) {
    if (!PL || PL.live) { return; }
    var dl = vD() ? vD() - vT() : 0;
    if (esWebOS2 && PL.ssOn && PL.ssCap && PL.fixOn && dl > 30 && V && V.ended) { PL.endSusp = 0; ssJump(vT()); return; }
    if (!force && (PL.isSeeking || PL.seeking || PL.acc || dl > 4)) { PL.endSusp = now(); return; }   /* fin falso (salto en curso o lejos del final) */
    PL.endSusp = 0;
    histSave(PL.it, vD() || V.duration || 0, vD() || V.duration || 0);
    var nx = PL.it.k === 'ep' ? nextEp(PL.it) : null;
    if (nx) { toast('Siguiente: T' + nx.season + ':E' + nx.num + ' · ' + nx.name); playVod(nx, PL.series, false); return; }
    plExit();
  }

  /* ---------- aviso dentro del reproductor ---------- */
  var MSG = null;
  function msg(title, text, btns) {
    var b = $('plMsg'); b.innerHTML = '<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p><div></div>';
    var row = b.lastChild; MSG = { btns: [], f: 0 };
    for (var i = 0; i < btns.length; i++) {
      (function (o, i) { var e = pointable(el('div', 'btn', esc(o.t)), function () { MSG.f = i; msgPaint(); }, function () { var m = MSG; MSG = null; cls(b, 'on', false); o.ok(); }); row.appendChild(e); MSG.btns.push(e); }(btns[i], i));
    }
    MSG.ok = btns; cls(b, 'on', true); msgPaint(); hudShow(true);
  }
  function msgPaint() { for (var i = 0; i < MSG.btns.length; i++) { cls(MSG.btns[i], 'f', i === MSG.f); } }
  function msgKey(k) {
    if (k === KEY.L) { MSG.f = Math.max(0, MSG.f - 1); msgPaint(); }
    else if (k === KEY.R) { MSG.f = Math.min(MSG.btns.length - 1, MSG.f + 1); msgPaint(); }
    else if (k === KEY.OK) { MSG.btns[MSG.f]._po(); }
    else if (k === KEY.BACK || k === KEY.ESC || k === KEY.BS) { MSG = null; cls($('plMsg'), 'on', false); plExit(); }
  }

  /* ---------- barra y botones ---------- */
  function hudBuild() {
    var it = PL.it, t = $('hudT'), s = $('hudS');
    if (PL.live) { t.innerHTML = '<span id="liveTag">EN VIVO</span>' + esc(it.name); s.innerHTML = PL.list && PL.list.length > 1 ? 'Canal ' + (PL.idx + 1) + ' de ' + PL.list.length + '   ·   ▲ ▼ cambiar de canal' : ''; }
    else if (it.k === 'ep') { t.innerHTML = esc(it.sname || (PL.series && PL.series.name) || ''); s.innerHTML = 'T' + it.season + ':E' + it.num + ' · ' + esc(it.name); }
    else { t.innerHTML = esc(it.name); s.innerHTML = ''; }
    cls($('bar'), 'hide', PL.live); cls($('hudT1'), 'hide', PL.live); cls($('hudT2'), 'hide', PL.live);
    var B = [], box = $('hudBtns'); box.innerHTML = '';
    if (!PL.live) { B.push({ id: 'pp', t: '❚❚ Pausa', ok: togglePause }); }
    B.push({ id: 'tr', t: '◉ Audio y subtítulos', ok: tracksMenu });
    if (it.k === 'ep') { B.push({ id: 'nx', t: '▶▶ Siguiente capítulo', ok: function () { var n = nextEp(PL.it); if (n) { playVod(n, PL.series, false); } else { toast('Es el último capítulo.'); } } }); B.push({ id: 'eps', t: '☰ Capítulos', ok: epsMenu }); }
    if (!PL.live) { B.push({ id: 'st', t: '↺ Desde el inicio', ok: function () { seekTo(0); } }); }
    if (esWebOS2 && !PL.live) { B.push({ id: 'sys', t: '▣ Abrir en Reproductor de la TV', ok: w2OpenSystem }); }
    if (PL.live) { B.push({ id: 'chs', t: '☰ Canales', ok: chMenu }); B.push({ id: 'fav', t: isFav(it) ? '✓ En Mis canales' : '＋ Mis canales', ok: function () { var on = favToggle(PL.it); toast(on ? 'Agregado a Mis canales' : 'Quitado de Mis canales'); hudBuild(); hudPaint(); } }); }
    PL.btns = [];
    for (var i = 0; i < B.length; i++) {
      (function (b, i) { var e = pointable(el('div', 'btn', esc(b.t)), function () { PL.zone = 'btns'; PL.bf = i; hudShow(); }, function () { b.ok(); }); e._id = b.id; box.appendChild(e); PL.btns.push(e); }(B[i], i));
    }
    PL.zone = PL.live ? 'btns' : 'bar'; PL.bf = Math.min(PL.bf, PL.btns.length - 1);
    var bar = $('bar'); bar._pf = function () { PL.zone = 'bar'; hudShow(); }; bar._po = function () { togglePause(); };
  }
  function hudPaint() {
    if (!PL) { return; }
    cls($('bar'), 'f', PL.zone === 'bar' && !PL.live);
    for (var i = 0; i < PL.btns.length; i++) {
      cls(PL.btns[i], 'f', PL.zone === 'btns' && i === PL.bf);
      if (PL.btns[i]._id === 'pp') { PL.btns[i].innerHTML = V && V.paused && PL.started ? '▶ Reproducir' : '❚❚ Pausa'; }
    }
    barPaint();
  }
  function curT() { return PL.acc ? Math.max(0, Math.min(vD() || 1e9, PL.accBase + PL.acc)) : vT(); }
  function barPaint() {
    if (!PL || PL.live || !V) { return; }
    var d = vD(), c = curT(), p = d ? Math.min(100, c * 100 / d) : 0;
    $('barF').style.width = p + '%'; $('barK').style.left = p + '%';
    var b = 0; try { if (V.buffered && V.buffered.length) { b = V.buffered.end(V.buffered.length - 1); } } catch (e) {}
    if (b) { b += PL.toff || 0; }
    $('barB').style.width = (d ? Math.min(100, b * 100 / d) : 0) + '%';
    $('hudT1').innerHTML = clock(c); $('hudT2').innerHTML = d ? '-' + clock(d - c) : '';
    var tip = $('barTip'); cls(tip, 'on', !!PL.acc); if (PL.acc) { tip.innerHTML = (PL.acc > 0 ? '+' : '−') + clock(Math.abs(PL.acc)); tip.style.left = p + '%'; }
  }
  function hudShow(stay) {
    if (!PL) { return; }
    PL.hud = true; cls($('hud'), 'off', false); hudPaint();
    clearTimeout(PL.hudT); if (!stay) { hudLater(); }
  }
  function hudLater() { clearTimeout(PL.hudT); PL.hudT = setTimeout(function () { if (PL && PL.started && V && !V.paused && !MSG && !POP && !PL.acc) { hudHide(); } else if (PL) { hudLater(); } }, 5000); }
  function hudHide() { if (!PL) { return; } PL.hud = false; cls($('hud'), 'off', true); }
  function togglePause() {
    if (!V || !PL.started) { return; }
    if (V.paused) { PL.userPause = false; vPlay(); hudLater(); } else { PL.userPause = true; try { V.pause(); } catch (e) {} hudShow(true); }
    hudPaint();
  }
  /* saltos: se acumulan los toques y se aplica uno solo al soltar */
  function seekStep(dir) {
    if (esWebOS2) { w2SeekStep(dir); return; }
    if (!V || !PL.started) { return; }
    var t = now();
    PL.accN = t - PL.lastKeyAt < 600 ? PL.accN + 1 : 0; PL.lastKeyAt = t;
    var step = PL.accN > 12 ? 60 : PL.accN > 5 ? 30 : 10;
    if (!PL.acc) { PL.accBase = vT(); }
    PL.acc += dir * step;
    var d = vD();
    if (d && PL.accBase + PL.acc > d - 5) { PL.acc = d - 5 - PL.accBase; }
    if (PL.accBase + PL.acc < 0) { PL.acc = -PL.accBase; }
    hudShow(true); barPaint();
    clearTimeout(PL.seekT); PL.seekT = setTimeout(function () { var goal = PL.accBase + PL.acc; PL.acc = 0; seekTo(goal); hudLater(); }, esWebOS2 ? 500 : 400);
  }
  /* webOS 2: saltos con la tecla mantenida. Con una 4K la TV entrega las repeticiones de la tecla con pausas largas:
     el salto se aplica al SOLTAR (keyup), el avance crece con el tiempo que se mantiene (no con la cantidad de repeticiones)
     y, si ya hay un salto en camino, se sigue desde ese punto (no desde el viejo) */
  function w2SeekStep(dir) {
    if (!V || !PL || PL.live) { return; }
    var t = now(), loading = !PL.started && PL.ssOn && PL.fixOn && PL.seekTo > 0;
    if (!PL.started && !loading) { return; }
    if (t - PL.lastKeyAt > 700) { PL.keyDown = false; }   /* se perdió el keyup */
    var held = !!PL.keyDown && PL.accDir === dir;
    PL.lastKeyAt = t; PL.keyDown = true;
    if (!PL.acc) {
      PL.accBase = loading ? PL.seekTo : (PL.pendGoal != null && t - PL.pendAt < 15000 && (PL.seeking || PL.isSeeking) ? PL.pendGoal : vT());
      PL.holdAt = t; PL.stepAt = 0; PL.accN = 0;
    }
    if (!held) { PL.holdAt = t; }
    PL.accDir = dir;
    if (!held || t - PL.stepAt >= 200) {   /* mantenida: un paso cada 0,2 s como máximo */
      var hd = t - PL.holdAt, step;
      if (held) { step = hd < 2000 ? 10 : hd < 5000 ? 30 : 60; }
      else { PL.accN = t - (PL.tapAt || 0) < 600 ? PL.accN + 1 : 0; step = PL.accN > 12 ? 60 : PL.accN > 5 ? 30 : 10; PL.tapAt = t; }
      PL.stepAt = t; PL.acc += dir * step;
      var d = vD();
      if (d && PL.accBase + PL.acc > d - 5) { PL.acc = d - 5 - PL.accBase; }
      if (PL.accBase + PL.acc < 0) { PL.acc = -PL.accBase; }
    }
    hudShow(true); barPaint();
    clearTimeout(PL.seekT); PL.seekT = setTimeout(w2SeekCommit, 1500);   /* por si la TV no avisa que se soltó */
  }
  function w2SeekUp() {
    if (!PL || !PL.acc) { if (PL) { PL.keyDown = false; } return; }
    PL.keyDown = false;
    clearTimeout(PL.seekT); PL.seekT = setTimeout(w2SeekCommit, 350);   /* deja sumar otro toque rápido */
  }
  function w2SeekCommit() {
    if (!PL || !PL.acc) { return; }
    var goal = PL.accBase + PL.acc; PL.acc = 0; PL.keyDown = false;
    PL.pendGoal = goal; PL.pendAt = now();
    if (!PL.started) { if (PL.ssOn && PL.fixOn) { ssJump(goal); } else { barPaint(); } return; }
    seekTo(goal); hudLater();
  }
  PLS.keyUp = function (k) {
    if (!esWebOS2 || !PL || MSG) { return; }
    if (k === KEY.L || k === KEY.R || k === KEY.FF || k === KEY.RW) { w2SeekUp(); }
  };
  /* webOS 2: tramo en el que la TV dice que se puede saltar (video.seekable); null si no hay ninguno usable */
  function w2Seekable() {
    var sk = V && V.seekable, a = 0, b = 0;
    try { if (sk && sk.length > 0) { a = sk.start(0); b = sk.end(sk.length - 1); } } catch (e) { return null; }
    if (!sk || !sk.length || !b || !isFinite(b) || b <= a + 5) { return null; }
    return { a: a, b: b };
  }
  function w2NoSeekMsg() {
    var big = V && (V.videoWidth > 1920 || V.videoHeight > 1088);
    toast(big ? 'Este video 4K no permite adelantar en webOS 2.0' : 'Este video no permite adelantar en webOS 2.0', 4000);
  }
  function seekTo(s, tries) {
    if (!V || !PL.started) { return; }
    if (esWebOS2 && PL.fixOn && (PL.ssOn || (!PL.fi && FIX.ok))) { PL.ssOn = true; ssJump(s); return; }   /* sin datos del archivo todavía: por el servicio, nunca a ciegas */
    if (esWebOS2) {
      /* webOS 2: solo dentro del tramo que la TV dice que se puede saltar; si no hay tramo (0 / Infinity)
         o el video ya volvió a 0:00 al adelantar, no se salta: así no se pierde el punto de la película */
      var R = PL.w2noSeek ? null : w2Seekable();
      if (!R) { if (V.readyState < 2 && (tries || 0) < 12) { var v1 = V; setTimeout(function () { if (V === v1) { seekTo(s, (tries || 0) + 1); } }, 250); return; } PL.acc = 0; barPaint(); w2NoSeekMsg(); return; }
      s = Math.max(R.a, Math.min(s, R.b - 5));
    }
    var d = V.duration && isFinite(V.duration) ? V.duration : 0;
    if (d) { s = Math.min(s, Math.max(0, d - 5)); }   /* nunca al final exacto: evita un 'ended' falso */
    s = Math.max(0, s);
    PL.seeking = true; PL.isSeeking = true; PL.seekAt = now(); PL.seekGoal = s; PL.seekC0 = V.currentTime; PL.endSusp = 0;
    spin(true, '', true);   /* al adelantar: solo el círculo con el porcentaje, desde el primer momento */
    if (esWebOS2) {
      /* webOS 2: solo con datos listos; pausa, salto y se reanuda en 'seeked' */
      if (V.readyState < 2 && (tries || 0) < 12) { var v0 = V; setTimeout(function () { if (V === v0) { seekTo(s, (tries || 0) + 1); } }, 250); barPaint(); return; }
      try { V.pause(); } catch (e0) {}
      PL.w2resume = true; PL.w2pre = V.currentTime || 0; PL.w2goal = s;
      if (PL.fixOn && PL.fi && PL.fi.ss) { PL.w2guard = { pre: PL.w2pre, goal: s, until: now() + 12000 }; }   /* la TV puede volver a 0:00 unos segundos después */
      try { V.currentTime = s; } catch (e1) {}
      clearTimeout(PL.w2rt); PL.w2rt = setTimeout(function () { if (PL && PL.w2resume) { PL.w2resume = false; PL.isSeeking = false; if (!PL.userPause) { vPlay(); } } }, 6000);
      barPaint(); return;
    }
    try { V.currentTime = s; } catch (e) {}
    if (V.paused && !PL.userPause) { vPlay(); }
    barPaint();
  }
  /* la TV volvió a 0:00 al adelantar: este video se adelanta por el servicio desde ahora (y se recuerda) */
  function ssFallback(pre, goal) {
    if (!PL || !PL.fixOn) { return false; }   /* el servicio decide si hay índice (antes se exigía saberlo de antemano) */
    PL.w2guard = null; store.set(ssKey(PL.it), 1); PL.ssOn = true; PL.seeking = false; PL.isSeeking = false;
    if (pre > 3) { histSave(PL.it, pre, vD() || (V && V.duration) || 0); }
    ssJump(goal);
    return true;
  }
  function fiLater(pl0) {
    if (pl0.fiAsk) { return; } pl0.fiAsk = true;
    fixGet('/mkvinfo?u=' + encodeURIComponent(pl0.urls[0]), 90000, function (fi) {
      if (PL !== pl0) { return; }
      if (!fi || !fi.ok) { pl0.fiAsk = false; return; }   /* se vuelve a pedir en el próximo arranque o salto */
      PL.fi = fi; svcVerCheck(fi.ver);
      if (!PL.ssAt) { PL.ssOn = ssWanted(); }   /* en un video armado por el servicio se sigue saltando por el servicio */
    });
  }
  /* el servicio solo se actualiza instalando el .ipk (la actualización desde la app cambia la app, no el servicio) */
  var SVC_NEED = 14, SVC_WARNED = false;
  /* versión del servicio apenas responde (antes de abrir el video): todas las versiones escriben «servicio vNN listo» en /log */
  function svcVerAsk() {
    if (FIX.verAsked) { return; } FIX.verAsked = true;
    var x = new XMLHttpRequest(), tm = setTimeout(function () { try { x.abort(); } catch (e) {} }, 4000);
    try {
      x.open('GET', 'http://127.0.0.1:' + FIX.port + '/log', true);
      x.onreadystatechange = function () {
        if (x.readyState !== 4) { return; } clearTimeout(tm);
        var m = x.status === 200 && /servicio v(\d+)/.exec(x.responseText || '');
        if (m) { svcVerCheck(parseInt(m[1], 10)); }
      };
      x.send(null);
    } catch (e) { clearTimeout(tm); }
  }
  function svcVerCheck(v) {
    FIX.ver = v || 0;
    if (FIX.ver >= SVC_NEED || SVC_WARNED) { return; }
    SVC_WARNED = true;
    toast('El servicio de la TV es antiguo (v' + (FIX.ver || '?') + '). Para adelantar bien instala el .ipk ' + VERSION + ' y reinicia la TV.', 9000);
  }
  function ssJump(s) {
    var d = vD(); if (d) { s = Math.min(s, Math.max(0, d - 5)); } s = Math.max(0, s);
    PL.acc = 0; PL.stalls = 0; PL.ssTry = 0;
    histSave(PL.it, s, d || 0);   /* «Continuar viendo» queda en el punto nuevo aunque se salga antes de que cargue */
    plOpen(PL.ui, s);
    spin(true, '', true);
  }
  PLS.key = function (k) {
    if (!PL) { return; }
    if (MSG) { msgKey(k); return; }
    var back = k === KEY.BACK || k === KEY.ESC || k === KEY.BS;
    if (back) { if (PL.acc) { clearTimeout(PL.seekT); PL.acc = 0; barPaint(); return; } if (PL.hud && PL.started) { hudHide(); return; } plExit(); return; }
    if (k === KEY.PLAY || k === KEY.PAUSE || k === KEY.PP) { togglePause(); return; }
    if (k === KEY.STOP) { plExit(); return; }
    if (PL.live) {
      if (!PL.hud && (k === KEY.U || k === KEY.D || k === KEY.CHU || k === KEY.CHD)) { chStep(k === KEY.U || k === KEY.CHU ? -1 : 1); return; }
      if (k === KEY.CHU || k === KEY.CHD) { chStep(k === KEY.CHU ? -1 : 1); return; }
      if (!PL.hud) { hudShow(); return; }
      if (k === KEY.L) { PL.bf = Math.max(0, PL.bf - 1); }
      else if (k === KEY.R) { PL.bf = Math.min(PL.btns.length - 1, PL.bf + 1); }
      else if (k === KEY.OK) { PL.btns[PL.bf]._po(); }
      else if (k === KEY.U || k === KEY.D) { hudHide(); chStep(k === KEY.U ? -1 : 1); return; }
      hudShow(); return;
    }
    if (k === KEY.FF || k === KEY.RW) { PL.zone = 'bar'; seekStep(k === KEY.FF ? 1 : -1); return; }
    if (!PL.hud) {
      /* primer toque con la barra oculta: solo se muestra, no adelanta */
      PL.zone = 'bar'; hudShow(); return;
    }
    if (PL.zone === 'bar') {
      if (k === KEY.L || k === KEY.R) { seekStep(k === KEY.R ? 1 : -1); return; }
      if (k === KEY.D) { PL.zone = 'btns'; }
      else if (k === KEY.OK) { togglePause(); }
    } else {
      if (k === KEY.L) { PL.bf = Math.max(0, PL.bf - 1); }
      else if (k === KEY.R) { PL.bf = Math.min(PL.btns.length - 1, PL.bf + 1); }
      else if (k === KEY.U) { PL.zone = 'bar'; }
      else if (k === KEY.OK) { PL.btns[PL.bf]._po(); }
    }
    hudShow();
  };
  function chStep(d) {
    if (!PL.list || PL.list.length < 2) { return; }
    var i = (PL.idx + d + PL.list.length) % PL.list.length;
    playLive(PL.list[i], PL.list, i);
    toast((i + 1) + '  ' + PL.list[i].name, 2000);
  }
  function chMenu() {
    var o = [], L = PL.list || [], from = Math.max(0, PL.idx - 60), to = Math.min(L.length, PL.idx + 60);
    for (var i = from; i < to; i++) { (function (i) { o.push({ t: (i + 1) + '   ' + L[i].name, sel: i === PL.idx, ok: function () { playLive(L[i], L, i); } }); }(i)); }
    pop('Canales', '', o);
  }
  function epsMenu() {
    var inf = INFO['s' + PL.it.sid]; if (!inf) { return; }
    var o = [], s, i;
    for (s = 0; s < inf.seasons.length; s++) {
      o.push({ t: 'TEMPORADA ' + inf.seasons[s].n, hd: true });
      for (i = 0; i < inf.seasons[s].eps.length; i++) { (function (ep) { o.push({ t: ep.num + '. ' + ep.name, sel: ep.id === PL.it.id, ok: function () { playVod(ep, PL.series, true); } }); }(inf.seasons[s].eps[i])); }
    }
    pop('Capítulos', '', o);
  }

  /* ---------- idiomas y subtítulos (los informa la TV, con el video ya en marcha) ---------- */
  var LANGS = { spa: 'Español', es: 'Español', esp: 'Español', lat: 'Español latino', 'es-419': 'Español latino', 'es-mx': 'Español latino', eng: 'Inglés', en: 'Inglés',
    por: 'Portugués', pt: 'Portugués', fre: 'Francés', fra: 'Francés', fr: 'Francés', ger: 'Alemán', deu: 'Alemán', de: 'Alemán', ita: 'Italiano', it: 'Italiano',
    jpn: 'Japonés', ja: 'Japonés', kor: 'Coreano', ko: 'Coreano', chi: 'Chino', zho: 'Chino', rus: 'Ruso', ara: 'Árabe',
    'es-es': 'Español (España)', 'es-us': 'Español latino', 'pt-br': 'Portugués (Brasil)', 'en-us': 'Inglés', 'en-gb': 'Inglés',
    cat: 'Catalán', pol: 'Polaco', tur: 'Turco', dut: 'Neerlandés', nld: 'Neerlandés', heb: 'Hebreo', hin: 'Hindi', tha: 'Tailandés', und: '', '': '' };
  function langName(l, i, kind) {
    var k = String(l || '').toLowerCase(), n = LANGS.hasOwnProperty(k) ? LANGS[k] : (l ? String(l).toUpperCase() : '');
    return n || (kind === 'a' ? 'Audio ' + (i + 1) : 'Subtítulo ' + (i + 1));
  }
  function tracksAsk() {
    if (!V || PL.tb || typeof PalmServiceBridge === 'undefined' || !V.mediaId) { return; }
    var seq = PL.seq, mid = V.mediaId;
    PL.mid = mid;
    PL.tb = luna('luna://com.webos.media/subscribe', { mediaId: mid, subscribe: true }, function (r) {
      if (!PL || PL.seq !== seq || !r || !r.sourceInfo) { return; }
      var si = r.sourceInfo, pi = (si.programInfo && si.programInfo[0]) || si, a = pi.audioTrackInfo || [], s = pi.subtitleTrackInfo || [], i;
      PL.tr = { got: true, audio: [], subs: [] };
      for (i = 0; i < a.length; i++) { PL.tr.audio.push(langName(a[i].language, i, 'a')); }
      for (i = 0; i < s.length; i++) { PL.tr.subs.push(langName(s[i].language, i, 's')); }
    });
  }
  /* pistas que el navegador ya conoce al llegar los datos (loadedmetadata): se leen sin consultar a la TV.
     Los subtítulos internos quedan en 'hidden': precargados y listos para mostrarse al instante. */
  function htmlTracks() {
    if (!V || !PL) { return; }
    var a = V.audioTracks, t = V.textTracks, i, before = PL.html ? PL.html.subs.length : -1;
    PL.html = { audio: [], subs: [] };
    try { for (i = 0; a && i < a.length; i++) { PL.html.audio.push(langName(a[i].language || a[i].label, i, 'a')); if (a[i].enabled) { PL.aSel = i; } } } catch (e) {}
    try {
      for (i = 0; t && i < t.length; i++) {
        var kd = t[i].kind || 'subtitles';
        if (kd !== 'subtitles' && kd !== 'captions') { continue; }
        if (t[i].mode === 'disabled') { t[i].mode = 'hidden'; }   /* la que ya se muestra no se toca */
        PL.html.subs.push({ i: i, n: langName(t[i].language || t[i].label, PL.html.subs.length, 's') });
      }
    } catch (e2) {}
    if (before >= 0 && PL.html.subs.length > before) { tracksRefresh(); }
  }
  /* pistas que el televisor anuncia tarde (addtrack) */
  function watchTracks() {
    var t = V && V.textTracks; if (!t || t._yv) { return; }
    t._yv = true;
    var f = function () { setTimeout(function () { htmlTracks(); subGuard(); }, 50); };
    try { if (t.addEventListener) { t.addEventListener('addtrack', f, false); } else { t.onaddtrack = f; } } catch (e) { try { t.onaddtrack = f; } catch (e2) {} }
  }
  function tracksRefresh(fk) { if (POP && POP.tag === 'tracks' && SCR === PLS) { tracksMenu(fk || POP.opts[POP.f] && POP.opts[POP.f].fk); } }

  /* ---------- subtítulos externos (.srt / .vtt): se bajan en segundo plano y se dibujan encima ---------- */
  var SUBS = { list: [], cues: [], i: 0, on: -1, last: '', off: 0 };
  function srtTime(x) { var m = /(\d+):(\d{2}):(\d{2})[,.](\d{1,3})/.exec(x) || /(\d{2}):(\d{2})[,.](\d{1,3})/.exec(x); if (!m) { return -1; } return m.length === 5 ? +m[1] * 3600 + +m[2] * 60 + +m[3] + +('0.' + m[4]) : +m[1] * 60 + +m[2] + +('0.' + m[3]); }
  function subParse(txt) {
    var out = [], blocks = String(txt || '').replace(/\r/g, '').replace(/^﻿/, '').split(/\n\s*\n/), b, L, j, tt;
    for (var i = 0; i < blocks.length; i++) {
      L = blocks[i].split('\n'); j = 0;
      while (j < L.length && L[j].indexOf('-->') < 0) { j++; }
      if (j >= L.length) { continue; }
      tt = L[j].split('-->'); b = { start: srtTime(tt[0]), end: srtTime(tt[1]) };
      b.text = L.slice(j + 1).join('\n').replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, '').replace(/^\s+|\s+$/g, '');
      if (b.start >= 0 && b.end > b.start && b.text) { out.push(b); }
    }
    out.sort(function (x, y) { return x.start - y.start; });
    return out;
  }
  /* al abrir la película se bajan los subtítulos externos que traiga la lista (si trae) */
  function subsPrepare(list) {
    SUBS.list = []; SUBS.off = 0;
    for (var i = 0; list && i < list.length; i++) {
      (function (s, idx) {
        var it = { n: langName(s.lang, idx, 's') + ' (externo)', url: s.url, cues: null };
        SUBS.list.push(it);
        http(s.url, 20000, function (t) { it.cues = subParse(t); }, function () { it.cues = []; });
      }(list[i], i));
    }
  }
  /* subtítulos de un MP4: la app baja, de a uno, los textos de los próximos 90 s y los dibuja */
  function subEmb(x, quiet) {
    var it = PL.it, seq = PL.seq, E = { cues: [], got: {}, tab: null, fails: 0 };
    if (SUBS.emb && SUBS.emb.scan) { SUBS.emb.scan.stop(); }
    SUBS.emb = E; SUBS.on = 9999; SUBS.i = 0; SUBS.cues = E.cues; subShow('');
    if (!quiet) { toast('Subtítulos: ' + x.n + ' (cargando...)'); }
    E.pumpStart = function () { pump(); };
    if (x.mkv && PL.fixOn && FIX.ok) { svcEmb(x, E, it, seq); return; }
    if (x.mkv) { mkvEmb(x, E, it, seq); return; }
    subsTable(it, x.k, function (tab) {
      if (SUBS.emb !== E || !PL || PL.seq !== seq) { return; }
      if (!tab || !tab.length) { toast('No se pudieron leer los subtítulos de este archivo.'); return; }
      E.tab = tab; pump();
    });
    function pump() {
      if (SUBS.emb !== E || !PL || !V) { return; }
      var c = V.currentTime || 0, best = -1, j;
      for (j = 0; j < E.tab.length; j++) {
        var m = E.tab[j];
        if (E.got[j] || m.t + m.d < c - 2) { continue; }
        if (m.t > c + 90) { break; }
        best = j; break;
      }
      if (best < 0) { E.wait = setTimeout(pump, 2000); return; }
      E.got[best] = true;
      (E.fetch || function (m, cb) { subsSample(it, m, cb); })(E.tab[best], function (txt) {
        if (SUBS.emb !== E) { return; }
        var dd = 0; if (txt && typeof txt === 'object') { dd = txt.d; txt = txt.text; }
        if (txt == null) { E.got[best] = false; if (++E.fails >= 3) { toast('El proveedor no deja leer los subtítulos mientras se reproduce.'); SUBS.emb = null; return; } }
        else {
          E.fails = 0;
          if (txt) {
            var cue = { start: E.tab[best].t, end: E.tab[best].t + (E.tab[best].d || dd || 4), text: txt }, q = E.cues.length;
            while (q > 0 && E.cues[q - 1].start > cue.start) { q--; }
            E.cues.splice(q, 0, cue);
          }
        }
        setTimeout(pump, 60);
      });
    }
  }
  /* webOS 2 con el servicio: los textos de la pista elegida llegan del servicio (los leyó de los mismos bytes del
     video, sin otra conexión al proveedor). Se piden cada 1,5 s los de alrededor del minuto actual. */
  function svcEmb(x, E, it, seq) {
    var sl = subsKnown(it), trk = sl && sl[x.k], u = PL.w2url || PL.urls[PL.ui], seen = {}, miss = 0;
    if (!trk || !trk.num) { mkvEmb(x, E, it, seq); return; }
    (function tick() {
      if (SUBS.emb !== E || !PL || PL.seq !== seq || !V) { return; }
      var c = vT();
      fixGet('/subs?u=' + encodeURIComponent(u) + '&n=' + trk.num + '&a=' + Math.floor(c - 10) + '&b=' + Math.ceil(c + 120), 5000, function (o) {
        if (SUBS.emb !== E || !PL || PL.seq !== seq) { return; }
        if (!o || !o.ok || !o.track) { if (++miss >= 4) { mkvEmb(x, E, it, seq); return; } }
        else {
          miss = 0;
          for (var i = 0; i < o.cues.length; i++) {
            var q0 = o.cues[i], key = Math.round(q0.s * 10); if (seen[key]) { continue; } seen[key] = 1;
            var cue = { start: q0.s, end: q0.e, text: q0.x }, q = E.cues.length;
            while (q > 0 && E.cues[q - 1].start > cue.start) { q--; }
            E.cues.splice(q, 0, cue);
          }
        }
        E.wait = setTimeout(tick, 1500);
      });
    }());
  }
  /* MKV: con el índice se bajan solo los bloques de texto; sin índice, se lee por trozos cerca del minuto actual */
  function mkvEmb(x, E, it, seq) {
    mkvIndex(it, function (X) {
      if (SUBS.emb !== E || !PL || PL.seq !== seq) { return; }
      var trk = X && X.tracks[x.k];
      if (!X || !trk || !trk.num) { toast('No se pudieron leer los subtítulos de este MKV.'); return; }
      var tab = X.by[trk.num];
      if (tab && tab.length) {
        E.tab = tab; E.fetch = function (m, cb) { mkvSample(it, X, trk, m, cb); };
        E.pumpStart();
        return;
      }
      /* sin índice de subtítulos */
      var seen = {};
      E.scan = mkvScanner(it, X, trk, function (c) {
        if (SUBS.emb !== E) { return; }
        var key = Math.round(c.start * 10); if (seen[key]) { return; } seen[key] = 1;
        var q = E.cues.length; while (q > 0 && E.cues[q - 1].start > c.start) { q--; }
        E.cues.splice(q, 0, c);
      }, function () { return V && V.duration > 0 && isFinite(V.duration) ? V.duration : 0; });
      (function tick() { if (SUBS.emb !== E || !V) { if (E.scan) { E.scan.stop(); } return; } E.scan.at(V.currentTime || 0); E.wait = setTimeout(tick, 1500); }());
    });
  }
  function subUse(k) {
    SUBS.emb = null;
    SUBS.on = k; SUBS.i = 0;
    SUBS.cues = k >= 0 && SUBS.list[k] ? SUBS.list[k].cues || [] : [];
    if (k >= 0 && SUBS.list[k] && !SUBS.list[k].cues) { var w = setInterval(function () { if (SUBS.on !== k) { clearInterval(w); return; } if (SUBS.list[k].cues) { SUBS.cues = SUBS.list[k].cues; clearInterval(w); } }, 500); }
    subShow(''); subTick();
  }
  function subShow(t) {
    if (esWebOS2 && (!PL || PL.sSel == null)) { t = ''; }   /* webOS 2: nada se dibuja solo, solo el subtítulo que el usuario eligió */
    if (SUBS.last === t) { return; } SUBS.last = t; var b = $('subBox'); if (!b) { return; } b.innerHTML = t ? '<span>' + esc(t).replace(/\n/g, '<br>') + '</span>' : '';
  }
  /* pistas de texto que el navegador muestra solas (default): se ocultan si el usuario no eligió ninguna */
  function subGuard() {
    if (!esWebOS2 || !PL || PL.sSel != null) { return; }   /* webOS 3.0+: no se toca (como la 4.2.1) */
    var t = V && V.textTracks, j;
    try { for (j = 0; t && j < t.length; j++) { if (t[j].mode === 'showing') { t[j].mode = 'hidden'; } } } catch (e) {}
  }
  function subTick() {
    if (SUBS.on < 0 || !V || !SUBS.cues.length) { return; }
    var c = vT() - SUBS.off, C = SUBS.cues, i = SUBS.i;   /* SUBS.off: ajuste de sincronía (+ atrasa, − adelanta) */
    if (i >= C.length || C[i].start > c) { i = 0; }
    while (i < C.length - 1 && C[i].end < c) { i++; }
    SUBS.i = i;
    subShow(C[i] && C[i].start <= c && C[i].end >= c ? C[i].text : '');
  }

  function offTxt() { return (SUBS.off > 0 ? '+' : SUBS.off < 0 ? '−' : '') + Math.abs(SUBS.off).toFixed(1) + ' s'; }

  /* ---------- menú de audio y subtítulos (el video sigue reproduciéndose detrás) ---------- */
  function tracksMenu(fk) {
    if (typeof fk !== 'string') { fk = null; }
    var T = PL.tr, H = PL.html || { audio: [], subs: [] }, o = [], i, isTv = typeof PalmServiceBridge !== 'undefined' && PL.mid;
    var aList = [], aMode = 'tv', guess = false, aNote = '';
    var AL = esWebOS2 && !PL.live ? audKnown(PL.it) : null;
    if (H.audio.length > 1 || (H.audio.length && !T.audio.length)) { aList = H.audio.slice(0); aMode = 'html'; }
    else if (esWebOS2) {
      /* webOS 2: el navegador no da video.audioTracks en MKV: los idiomas se leen de la cabecera del archivo.
         Nunca se inventan pistas: si hay una sola, o la TV no deja cambiarlas, se muestra solo la que suena. */
      if (AL && AL.length) {
        if (AL.length > 1 && isTv) { for (i = 0; i < AL.length; i++) { aList.push(audLabel(AL[i], i)); } }
        else {
          var di = 0; for (i = 0; i < AL.length; i++) { if (AL[i].def) { di = i; break; } }
          aList = [audLabel(AL[di], di, AL.length === 1) + (AL.length === 1 ? ' (Pista única en webOS 2.0)' : ' (la única que esta TV deja usar)')];
          aMode = 'none'; PL.aSel = 0;
          if (AL.length > 1) { aNote = 'Este archivo trae ' + AL.length + ' audios, pero webOS 2.0 no deja cambiarlos dentro de la app.'; }
        }
      } else if (T.audio.length) { aList = T.audio.slice(0); }
    }
    else if (T.audio.length) { aList = T.audio.slice(0); }
    else if (isTv) { aList = ['Audio 1', 'Audio 2', 'Audio 3']; guess = true; }
    o.push({ t: 'AUDIO', hd: true });
    if (!aList.length) { o.push({ t: esWebOS2 && !PL.live && AL === undefined && !PL.probeTried ? 'Audio (leyendo el idioma...)' : 'Audio original', sel: true }); }
    if (esWebOS2 && !PL.live && PL.probeTried && AL === undefined) { aNote = 'No se pudo leer el archivo para saber sus idiomas.'; }
    for (i = 0; i < aList.length; i++) { (function (i) { o.push({ fk: 'a' + i, t: aList[i], sel: (PL.aSel || 0) === i && !PL.altOn, ok: function () { setAudio(i, aList[i], aMode); } }); }(i)); }
    /* otro idioma que la lista da como otro enlace: se cambia guardando el minuto */
    var alts = PL.it.alts || [];
    for (i = 0; i < alts.length; i++) { (function (a) { o.push({ t: a.name + ' (otro enlace)', sel: PL.altOn === a.url, ok: function () { cambiarFuente(a.url); } }); }(alts[i])); }
    o.push({ t: 'SUBTÍTULOS', hd: true });
    o.push({ fk: 'off', t: esWebOS2 ? 'Desactivado' : 'Desactivados', sel: PL.sSel == null, ok: function () { setSub(null); } });
    /* subtítulos: los que conoce el navegador; si no, los que informa la TV; si la TV no dice
       nada, los que se leyeron del archivo en la ficha (Español, Inglés...); y si tampoco se
       pudieron leer, opciones numeradas que igual se le piden a la TV */
    /* subtítulos SIN servicios privados de la TV (webOS los bloquea a las apps de terceros):
       1) los que da el navegador (video.textTracks, 'showing' / 'hidden');
       2) si no hay, los del archivo MP4, que la app baja y dibuja ella misma encima del video;
       3) los de texto dentro de un MKV (la app los lee por Range y los dibuja);
       4) los externos (.srt / .vtt). */
    var sList = [], probe = subsKnown(PL.it), mkvOnly = false;
    if (esWebOS2 && !PL.live && (probe == null || AL === undefined) && !PL.probing && !PL.probeTried && PL.started && !H.subs.length) {
      if (probe != null) { var pk = 'v4_sp_' + SRC + '_' + hKey(PL.it); delete SPROBE[pk]; store.del(pk); probe = null; }
      PL.probing = true; var sq = PL.seq;
      subsProbe(PL.it, function () { if (PL && PL.seq === sq) { PL.probing = false; PL.probeTried = true; tracksRefresh(); } });
    }
    var w3emb = false;
    if (!esWebOS2 && probe && probe.length) { for (i = 0; i < probe.length; i++) { if (probe[i].fmt === 'mkv' && mkvTextCodec(probe[i].codec)) { w3emb = true; } } }
    for (i = 0; i < H.subs.length && !w3emb; i++) { sList.push({ n: H.subs[i].n, how: 'html', k: H.subs[i].i }); }
    if (!sList.length && probe && probe.length) {
      for (i = 0; i < probe.length; i++) {
        var p = probe[i], isMp4 = p.fmt === 'mp4' || (!p.fmt && /^(mp4|m4v|mov)$/i.test(PL.it.ext || ''));
        if (isMp4 && (!p.codec || /^(tx3g|wvtt|text|stpp)$/.test(p.codec)) && p.codec !== 'stpp') { sList.push({ n: subLabel(p, i), how: 'emb', k: i }); }
        else if (p.fmt === 'mkv' && mkvTextCodec(p.codec)) { sList.push({ n: (esWebOS2 ? 'Subtítulo ' : '') + subLabel(p, i), how: 'emb', k: i, mkv: true }); }
        else if (p.fmt === 'mkv') { sList.push({ n: (esWebOS2 ? 'Subtítulo ' : '') + subLabel(p, i) + ' (imagen)', how: 'img', k: i }); mkvOnly = true; }
        else { mkvOnly = true; }
      }
    }
    for (i = 0; i < SUBS.list.length; i++) { sList.push({ n: SUBS.list[i].n, how: 'ext', k: i }); }
    for (i = 0; i < sList.length; i++) { (function (x, i) { o.push({ t: x.n, sel: !!PL.subX && PL.subX.how === x.how && PL.subX.k === x.k, fk: x.fk || ('s' + i), ok: function () { setSub(i, x); } }); }(sList[i], i)); }
    /* sincronía: solo para los subtítulos que dibuja la app (externos, en línea o del MP4) */
    if (SUBS.on >= 0) {
      o.push({ t: 'SINCRONÍA: ' + offTxt(), hd: true });
      o.push({ t: 'Adelantar 0.5 s (salen antes)', fk: 'sy-', keep: true, ok: function () { SUBS.off = Math.round((SUBS.off - 0.5) * 10) / 10; SUBS.i = 0; SUBS.last = null; subTick(); tracksMenu('sy-'); } });
      o.push({ t: 'Atrasar 0.5 s (salen después)', fk: 'sy+', keep: true, ok: function () { SUBS.off = Math.round((SUBS.off + 0.5) * 10) / 10; SUBS.i = 0; SUBS.last = null; subTick(); tracksMenu('sy+'); } });
    }
    var note = guess ? 'La TV no dio los nombres de los idiomas: prueba los números.' : (PL.started ? '' : 'Espera a que empiece el video.');
    if (aNote) { note = (note ? note + ' ' : '') + aNote; }
    if (esWebOS2 && !PL.live) { note = (note ? note + ' ' : '') + 'Si ves subtítulos que no elegiste, apágalos con el botón SUBTITLE o en Ajustes de la TV > Accesibilidad.'; }
    if (PL.probing) { note = (note ? note + ' ' : '') + 'Leyendo los subtítulos del archivo...'; }
    if (mkvOnly) { note = (note ? note + ' ' : '') + 'Los subtítulos marcados «imagen» (PGS/VobSub) no se pueden dibujar; los de texto sí.'; }
    var f = null;
    if (fk) { for (i = 0; i < o.length; i++) { if (o[i].fk === fk) { f = i; break; } } }
    pop('Audio y subtítulos', note, o, { f: f });
    POP.tag = 'tracks';
  }
  /* nombre de un audio leído del archivo: «Audio Español», «Audio Inglés»... (latino / España si el nombre lo dice) */
  function audLabel(p, i, one) {
    var k = String(p.lang || '').toLowerCase(), n = LANGS.hasOwnProperty(k) && LANGS[k] ? LANGS[k] : '', x = String(p.name || '');
    if (/latin|lat\b|419|m[eé]x/i.test(x + ' ' + k) && /^Español$/.test(n)) { n = 'Español latino'; }
    if (/castell|spain|españa|\bes-es\b/i.test(x + ' ' + k) && /^Español/.test(n)) { n = 'Español (España)'; }
    if (!n) { n = k && k !== 'und' ? k.toUpperCase() : 'sin idioma' + (one ? '' : ' (pista ' + (i + 1) + ')'); }   /* pista real sin idioma en el archivo */
    return 'Audio ' + n;
  }
  /* nombre de un subtítulo leído del archivo: idioma + forzados / latino si el archivo lo indica */
  function subLabel(p, i) {
    var n = langName(p.lang, i, 's'), x = String(p.name || '');
    if (/latin|lat\b|419|m[eé]x/i.test(x + ' ' + p.lang) && /^Español$/.test(n)) { n = 'Español latino'; }
    if (/castell|spain|españa|\bes-es\b/i.test(x + ' ' + p.lang) && /^Español/.test(n)) { n = 'Español (España)'; }
    if (p.forced || /forz|forced/i.test(x)) { n += ' (forzados)'; }
    else if (/sdh|cc\b|sordos/i.test(x)) { n += ' (para sordos)'; }
    return n;
  }
  /* cambio de idioma sin recargar el enlace ni perder lo cargado */
  function setAudio(i, name, mode) {
    if (mode === 'none') { toast(name.replace(/ \(.*\)$/, '') + ': es el audio que suena.'); return; }
    PL.aSel = i; PL.altOn = null;
    if (mode === 'html' && V && V.audioTracks) {
      for (var j = 0; j < V.audioTracks.length; j++) { try { V.audioTracks[j].enabled = j === i; } catch (e) {} }
    } else if (PL.mid && typeof PalmServiceBridge !== 'undefined') {
      luna('luna://com.webos.media/selectTrack', { type: 'audio', index: i, mediaId: PL.mid });
      /* la TV aplica el audio nuevo al moverse un poco */
      var c = V.currentTime; setTimeout(function () { try { if (V) { V.currentTime = Math.max(0, c - 1); } } catch (e2) {} }, 300);
    }
    toast(/^Audio /.test(name) ? name : 'Audio: ' + name);
  }
  function setSub(i, x) {
    PL.sSel = i; PL.subX = x || null;
    var t = V && V.textTracks, j;
    try { for (j = 0; t && j < t.length; j++) { if (t[j].mode === 'showing') { t[j].mode = 'hidden'; } } } catch (e) {}
    if (SUBS.on >= 0 || SUBS.emb) { subUse(-1); }
    var sb = $('subBox');
    if (i == null) {
      SUBS.emb = null; SUBS.cues = []; SUBS.last = null; subShow('');
      if (esWebOS2 && sb) { sb.style.display = 'none'; }
      toast(esWebOS2 ? 'Si aún ves subtítulos en pantalla, apágalos con el botón SUBTITLE o en Ajustes de la TV > Accesibilidad' : 'Subtítulos desactivados', esWebOS2 ? 4000 : 0);
      return;
    }
    if (sb) { sb.style.display = ''; }
    if (x.how === 'html') { try { t[x.k].mode = 'showing'; } catch (e2) {} }
    else if (x.how === 'ext') { subUse(x.k); }
    else if (x.how === 'emb' && x.mkv && !esWebOS2 && !PL.fixOn && !PL.live && !FIX.no) { w3SubVia(x); return; }
    else if (x.how === 'emb') { subEmb(x); return; }
    else if (x.how === 'img') { PL.sSel = null; PL.subX = null; toast('Ese subtítulo es una imagen (PGS/VobSub): la app solo puede mostrar subtítulos de texto.'); return; }
    toast('Subtítulos: ' + x.n);
  }
  /* webOS 3: los subtítulos de un MKV se leen del MISMO video que pasa por el servicio de la app. Antes la app bajaba
     la película otra vez en trozos de 1 MB para buscarlos: con un proveedor lento (y pocas conexiones) el video se
     trababa y los subtítulos nunca llegaban. Se reabre en el mismo minuto por el servicio; si no hay servicio, como antes. */
  var W3SVC = false;
  function w3SubVia(x) {
    var pl0 = PL, at = vT();
    spin(true, 'Activando subtítulos...');
    fixService(function (ok) {
      if (PL !== pl0 || SCR !== PLS) { return; }
      if (!ok) { spin(false); subEmb(x); return; }
      W3SVC = true; plSave();
      toast('Subtítulos: ' + x.n);
      plOpen(PL.ui, at);   /* started() vuelve a activar PL.subX, ya por el servicio */
    });
  }
  /* otro enlace (por ejemplo, el mismo título en otro idioma): se guarda el minuto y se retoma al cargar */
  function cambiarFuente(url) {
    if (!V || !PL) { return; }
    var at = vT();
    PL.altOn = url; PL.urls = [url];
    plOpen(0, at);
  }

  /* ================= agregar lista ================= */
  var LOGIN = { el: null, f: 0, items: [] };
  LOGIN.enter = function (arg) {
    LOGIN.canBack = !!(arg && arg.back) && !!acct;
    var b = $('lgBox');
    var q = $('lgQr');
    if (!q) { q = el('div', ''); q.id = 'lgQr'; LOGIN.el.appendChild(q); }
    q.innerHTML = '<div id="lgQrT">Usa tu celular</div><canvas id="lgQrC" width="360" height="360"></canvas>' +
      '<div class="lgQrH">1. Escanea el código con la cámara del celular.</div><div class="lgQrH">2. Escribe tu lista y toca «Enviar a la TV».</div><div id="lgQrS"></div>';
    b.innerHTML = '<div id="lgLogo">YarcoTV</div><div id="lgSub">Ingresa los datos de tu lista IPTV (Xtream). También puedes pegar en «Servidor» el enlace completo get.php?username=...&amp;password=...</div>' +
      '<input class="inp" id="lgH" placeholder="Servidor (ej. http://servidor.com:80)" autocomplete="off">' +
      '<input class="inp" id="lgU" placeholder="Usuario" autocomplete="off">' +
      '<input class="inp" id="lgP" placeholder="Contraseña" autocomplete="off">' +
      '<div id="lgMsg"></div><div id="lgBtns"></div>';
    var btns = $('lgBtns');
    var go = pointable(el('div', 'btn pri', 'Conectar'), function () { LOGIN.f = 3; lgPaint(); }, lgGo); btns.appendChild(go);
    LOGIN.items = [$('lgH'), $('lgU'), $('lgP'), go];
    if (LOGIN.canBack) { var bk = pointable(el('div', 'btn', 'Volver'), function () { LOGIN.f = 4; lgPaint(); }, function () { showScreen(MAIN); }); btns.appendChild(bk); LOGIN.items.push(bk); }
    for (var i = 0; i < 3; i++) {
      (function (inp, i) {
        pointable(inp, function () { LOGIN.f = i; lgPaint(); }, function () { LOGIN.f = i; lgPaint(); try { inp.focus(); } catch (e) {} });
        inp.addEventListener('keydown', function (e) {
          var k = e.keyCode;
          if (k === KEY.OK) { e.preventDefault(); e.stopPropagation(); try { inp.blur(); } catch (x) {} if (i === 0) { lgParse(); } LOGIN.f = Math.min(i + 1, 3); lgPaint(); }
          else if (k === KEY.U || k === KEY.D || k === KEY.BACK) { e.preventDefault(); e.stopPropagation(); try { inp.blur(); } catch (x2) {} if (i === 0) { lgParse(); } if (k !== KEY.BACK) { LOGIN.f = Math.max(0, Math.min(LOGIN.items.length - 1, i + (k === KEY.U ? -1 : 1))); } lgPaint(); }
        }, false);
      }(LOGIN.items[i], i));
    }
    LOGIN.f = 0; lgPaint();
    qrStart();
  };
  LOGIN.leave = function () { qrStop(); };

  /* ---------- poner la lista desde el celular (código QR) ----------
     La TV muestra un QR con una página para el celular. El celular cifra los datos con la clave del QR
     y los deja en un canal público de paso (ntfy.sh) con un nombre al azar; la TV los recoge y descifra. */
  var NTFY = window.RT_NTFY || 'http://ntfy.sh';   /* http en la TV: las TVs antiguas no reconocen el certificado de ntfy.sh; el contenido va cifrado */
  var PHONE = window.RT_PHONE || 'https://raw.githack.com/rissolay1/yarcotv/main/web/lista.html';
  var QRS = { t: 0 };
  function rnd(n) { var c = 'abcdefghijkmnpqrstuvwxyz23456789', s = ''; for (var i = 0; i < n; i++) { s += c.charAt(Math.floor(Math.random() * c.length)); } return s; }
  function imul(a, b) { var ah = (a >>> 16) & 65535, al = a & 65535, bh = (b >>> 16) & 65535, bl = b & 65535; return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0)) | 0; }
  function keyStream(key, n) {
    var s = 2166136261, i, out = [];
    for (i = 0; i < key.length; i++) { s = imul(s ^ key.charCodeAt(i), 16777619) >>> 0; }
    if (!s) { s = 1; }
    for (i = 0; i < n; i++) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; out.push(s & 255); }
    return out;
  }
  function unseal(txt, key) {
    try {
      if (String(txt).indexOf('yv1:') !== 0) { return null; }
      var raw = atob(String(txt).slice(4)), ks = keyStream(key, raw.length), o = '';
      for (var i = 0; i < raw.length; i++) { o += String.fromCharCode(raw.charCodeAt(i) ^ ks[i]); }
      return JSON.parse(decodeURIComponent(escape(o)));
    } catch (e) { return null; }
  }
  function qrDraw(cv, text) {
    var q = new RTQR(-1, 1); q.addData(text); q.make();
    var n = q.getModuleCount(), quiet = 3, tot = n + quiet * 2, px = Math.floor(cv.width / tot), off = Math.floor((cv.width - px * tot) / 2), g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000000';
    for (var r = 0; r < n; r++) { for (var c = 0; c < n; c++) { if (q.isDark(r, c)) { g.fillRect(off + (c + quiet) * px, off + (r + quiet) * px, px, px); } } }
  }
  function qrStart() {
    qrStop();
    var box = $('lgQr'); if (!box || typeof RTQR === 'undefined') { if (box) { box.style.display = 'none'; } return; }
    QRS.topic = 'yarcotv-' + rnd(20); QRS.key = rnd(20); QRS.since = Math.floor(now() / 1000) - 10; QRS.busy = false;
    var url = PHONE + '#t=' + QRS.topic + '&k=' + QRS.key + (window.RT_NTFY ? '&n=' + encodeURIComponent(NTFY) : '');
    try { qrDraw($('lgQrC'), url); } catch (e) { box.style.display = 'none'; return; }
    $('lgQrS').innerHTML = 'Esperando los datos del celular...';
    var mine = QRS.topic;
    QRS.t = setInterval(function () {
      if (QRS.busy || QRS.topic !== mine) { return; }
      QRS.busy = true;
      http(NTFY + '/' + mine + '/json?poll=1&since=' + QRS.since, 10000, function (t) {
        QRS.busy = false;
        var lines = String(t || '').split(/\r?\n/), j, m, a;
        for (j = 0; j < lines.length; j++) {
          try { m = JSON.parse(lines[j]); } catch (e) { continue; }
          if (!m || m.event !== 'message') { continue; }
          a = unseal(m.message, QRS.key);
          if (a && a.host && a.user && a.pass && QRS.topic === mine) {
            qrStop(); $('lgQrS').innerHTML = 'Datos recibidos. Conectando...';
            $('lgH').value = a.host; $('lgU').value = a.user; $('lgP').value = a.pass; lgGo(); return;
          }
        }
      }, function () { QRS.busy = false; });
    }, 3000);
  }
  function qrStop() { clearInterval(QRS.t); QRS.t = 0; QRS.topic = ''; }
  function lgParse() { var a = parseAccount($('lgH').value); if (a) { $('lgH').value = a.host; $('lgU').value = a.user; $('lgP').value = a.pass; } }
  function lgPaint() { for (var i = 0; i < LOGIN.items.length; i++) { cls(LOGIN.items[i], 'f', i === LOGIN.f); } }
  function lgGo() {
    lgParse();
    var a = { host: normHost($('lgH').value), user: cleanName($('lgU').value), pass: cleanName($('lgP').value) };
    if (!a.host || !a.user || !a.pass) { $('lgMsg').innerHTML = 'Completa servidor, usuario y contraseña, o usa el código QR con tu celular.'; return; }
    $('lgMsg').innerHTML = 'Conectando...';
    login(a, function () { resetViews(); showScreen(MAIN); openView(0); }, function (e) { $('lgMsg').innerHTML = esc(e); });
  }
  LOGIN.key = function (k) {
    if (k === KEY.U) { LOGIN.f = Math.max(0, LOGIN.f - 1); }
    else if (k === KEY.D) { LOGIN.f = Math.min(LOGIN.items.length - 1, LOGIN.f + 1); }
    else if (k === KEY.L && LOGIN.f > 3) { LOGIN.f--; }
    else if (k === KEY.R && LOGIN.f >= 3 && LOGIN.f < LOGIN.items.length - 1) { LOGIN.f++; }
    else if (k === KEY.OK) { var e = LOGIN.items[LOGIN.f]; if (e._po) { e._po(); } return; }
    else if (k === KEY.BACK || k === KEY.ESC) { if (LOGIN.canBack) { showScreen(MAIN); } else { askExit(); } return; }
    lgPaint();
  };

  /* ================= actualizaciones (misma carpeta de GitHub que la versión anterior) ================= */
  function vcmp(a, b) { a = String(a || '0').split('.'); b = String(b || '0').split('.'); for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = +a[i] || 0, y = +b[i] || 0; if (x !== y) { return x > y ? 1 : -1; } } return 0; }
  function checkUpdate(manual) {
    if (manual) { toast('Buscando una versión nueva...'); }
    httpJson(UPD + 'version.json?t=' + now(), 12000, function (j) {
      var lv = String((j && (j.latest || j.version)) || '');
      if (!lv || vcmp(lv, VERSION) <= 0) { if (manual) { toast('Ya tienes la versión más reciente (' + VERSION + ')'); } return; }
      var ask = function () {
        if (SCR === PLS || POP) { setTimeout(ask, 20000); return; }
        pop('Hay una versión nueva: ' + lv, j.notas || 'Mejoras y correcciones.', [{ t: 'Instalar ahora', ok: function () { getUpdate(lv); } }, { t: 'Más tarde' }]);
      };
      ask();
    }, function () { if (manual) { toast('Sin conexión con GitHub. Revisa el internet de la TV.'); } });
  }
  function getUpdate(lv) {
    var files = ['body.html', 'app.css', 'qr.js', 'app.js'], pkg = {}, i = 0, bust = '?t=' + now();
    toast('Descargando la versión ' + lv + '...', 60000);
    (function next() {
      if (i >= files.length) {
        if (!pkg['app.js'] || pkg['app.js'].length < 2000) { toast('La descarga llegó incompleta. Intenta otra vez.'); return; }
        store.set('rt_upd', { ver: lv, files: pkg, at: now() }); store.set('rt_upd_new', lv); store.del('rt_fab_on');
        toast('Listo. Reiniciando YarcoTV...'); setTimeout(function () { location.reload(); }, 1200); return;
      }
      var f = files[i++];
      http(UPD + f + bust, 45000, function (t) { pkg[f] = t; next(); }, function () { toast('No se pudo descargar la actualización.'); });
    }());
  }

  /* ================= versión de fábrica ================= */
  var FAB_FILES = ['body.html', 'app.css', 'qr.js', 'app.js'];
  function fabSaved() { var f = store.get('rt_fab', null); return f && f.ver === FAB_VER && f.files && f.files['app.js'] ? f : null; }
  /* la primera vez que corre la versión de fábrica, se guarda una copia completa en la TV */
  function fabSnapshot() {
    if (VERSION !== FAB_VER || fabSaved()) { return; }
    var up = store.get('rt_upd', null);
    if (window.RT_REMOTE && up && up.ver === FAB_VER && up.files) { store.set('rt_fab', { ver: FAB_VER, files: up.files, at: now() }); return; }
    if (window.RT_REMOTE) { return; }
    var pkg = {}, i = 0;
    (function next() {
      if (i >= FAB_FILES.length) { store.set('rt_fab', { ver: FAB_VER, files: pkg, at: now() }); return; }
      var f = FAB_FILES[i++];
      http(f, 8000, function (t) { pkg[f] = t; next(); }, function () {});
    }());
  }
  function fabUse(files) {
    if (files) { store.set('rt_fab', { ver: FAB_VER, files: files, at: now() }); }
    store.set('rt_fab_on', true); store.set('rt_fab_bundled', window.RT_BUNDLED || '');
    store.del('rt_upd');
    toast('Volviendo a la versión de fábrica ' + FAB_VER + '...'); setTimeout(function () { location.reload(); }, 1200);
  }
  function fabRestore() {
    if (fabSaved()) { fabUse(null); return; }
    /* sin copia en la TV: se baja desde GitHub (etiqueta fija que nunca cambia) */
    toast('Descargando la versión de fábrica...', 60000);
    var pkg = {}, i = 0;
    (function next() {
      if (i >= FAB_FILES.length) { if (pkg['app.js'] && pkg['app.js'].length > 2000) { fabUse(pkg); } else { toast('La descarga llegó incompleta. Intenta otra vez.'); } return; }
      var f = FAB_FILES[i++];
      http(FAB_URL + f, 45000, function (t) {
        /* la copia de la 4.2.8 se publicó antes de ser «de fábrica»: se le avisa que ella es la de fábrica
           (así su menú dice «En uso» y no ofrece volver a otra). El resto del archivo queda igual */
        if (f === 'app.js') { t = t.replace("var FAB_VER = '4.1.2';", "var FAB_VER = '" + FAB_VER + "';").replace("/yarcotv/fabrica-' + FAB_VER", "/yarcotv/estable-' + FAB_VER"); }
        pkg[f] = t; next();
      }, function () { toast('No se pudo descargar la versión de fábrica. Revisa el internet de la TV.'); });
    }());
  }
  function fabMenu() {
    var on = !!window.RT_FAB || (VERSION === FAB_VER);
    pop('Versión de fábrica: ' + FAB_VER,
      on ? 'Ya estás usando la versión de fábrica. Si una actualización futura falla, vuelve aquí para regresar a ella.' :
        'Estás en la versión ' + VERSION + '. Si algo anda mal, puedes volver a la ' + FAB_VER + '. Tus listas, «Mi lista» y lo que estabas viendo se conservan.',
      on ? [{ t: 'Cerrar' }] : [{ t: 'Volver a la versión ' + FAB_VER, ok: fabRestore }, { t: 'Cancelar' }], { f: on ? 0 : 1 });
  }

  /* ================= arranque ================= */
  function fit() { document.documentElement.style.fontSize = (Math.max(320, window.innerHeight || 720) / 54) + 'px'; }
  function onKey(e) {
    var k = e.keyCode, a = document.activeElement;
    if (a && a.tagName === 'INPUT') { return; }
    if (k >= 37 && k <= 40) { MOVED = false; if (PTR) { ptr(false); } }
    if ([KEY.L, KEY.U, KEY.R, KEY.D, KEY.OK, KEY.BACK, KEY.BS, KEY.ESC, KEY.CHU, KEY.CHD].indexOf(k) >= 0) { e.preventDefault(); }
    try {
      if (POP) { popKey(k); return; }
      if (SCR && SCR.key) { SCR.key(k); }
    } catch (err) { if (window.console) { console.log('tecla', err && err.message); } }
  }
  /* el puntero solo cuenta si de verdad se movió: una tarjeta que aparece debajo del puntero quieto no se roba el foco */
  var MOVED = false;
  function onMove() { MOVED = true; }
  function onOver(e) { if (!MOVED) { return; } var t = findUp(e.target, '_pf'); if (t) { if (!PTR) { ptr(true); } if (POP && !inside(t, $('pop'))) { return; } t._pf(); } }
  function inside(e, box) { while (e) { if (e === box) { return true; } e = e.parentNode; } return false; }
  function onClick(e) { var t = findUp(e.target, '_po'); if (t) { if (POP && !inside(t, $('pop'))) { return; } if (t.tagName === 'INPUT') { t._pf && t._pf(); try { t.focus(); } catch (x) {} return; } t._po(); } }
  function onWheel(e) {
    var d = (e.wheelDelta || -e.deltaY || 0) > 0 ? KEY.U : KEY.D; e.preventDefault();
    if (POP) { popKey(d); return; }
    if (SCR && SCR.key && SCR !== PLS) { SCR.key(d); }
  }
  /* en modo ligero, con un video en pantalla no se hace ningún trabajo de fondo */
  function bgBusy() { return esWebOS2 && SCR === PLS; }
  function init() {
    w2Detect(); fit(); devLoad(); window.addEventListener('resize', fit, false);
    var app = $('app');
    app.innerHTML =
      '<div id="login" class="scr"><div id="lgBox"></div></div>' +
      '<div id="main" class="scr"><div id="vHome" class="view"></div><div id="vLive" class="view"></div><div id="vMovie" class="view"></div><div id="vSeries" class="view"></div>' +
      '<div id="vFav" class="view"></div><div id="vSearch" class="view"></div><div id="vSet" class="view"></div>' +
      '<div id="nav"><div id="navLogo">YARCOTV</div><div id="navItems"></div><div id="navAcct" class="ell"></div></div></div>' +
      '<div id="det" class="scr"><div id="detBg"></div><div id="detShade"></div><div id="detPo"></div><div id="detTx"><div id="detTitle"></div><div id="detMeta"></div><div id="detPlot"></div><div id="detCast"></div></div>' +
      '<div id="detBtns"></div><div id="detSeas"></div><div id="detEpsW"><div id="detEps"></div></div>' +
      '<div id="detMore" class="hide"><div id="detMoreT"></div><div id="detMoreS"><div id="detMoreI"></div></div></div></div>' +
      '<div id="pl" class="scr"><div id="vbox"></div><div id="plSpin"><div id="plSpW"><div class="spn"></div><div id="plSpP"></div></div><div id="plSpinTx"></div></div>' +
      '<div id="hud"><div id="hudTop"><div id="hudT"></div><div id="hudS"></div></div><div id="hudBot"><div id="bar"><div id="barB"></div><div id="barF"></div><div id="barK"></div><div id="barTip"></div></div>' +
      '<div id="hudT1"></div><div id="hudT2"></div><div id="hudBtns"></div></div></div><div id="subBox"></div><div id="plMsg"></div></div>' +
      '<div id="pop"><div id="popBox"><div id="popT"></div><div id="popS"></div><div id="popL"><div id="popLI"></div></div></div></div>' +
      '<div id="toast"></div><div id="boot2">Conectando con tu lista...</div>';
    LOGIN.el = $('login'); DETS.el = $('det'); PLS.el = $('pl');
    mainBuild();
    document.addEventListener('keydown', onKey, false);
    document.addEventListener('keyup', function (e) { try { if (!POP && SCR && SCR.keyUp) { SCR.keyUp(e.keyCode); } } catch (err) {} }, false);
    document.addEventListener('mouseover', onOver, false);
    document.addEventListener('mousemove', onMove, false);
    document.addEventListener('click', onClick, false);
    document.addEventListener('mousewheel', onWheel, { passive: false });
    document.addEventListener('webOSRelaunch', function () { if (SCR === PLS) { return; } }, false);
    document.addEventListener('visibilitychange', function () { if (document.hidden && SCR === PLS && V && !V.paused) { plSave(); } }, false);
    var b2 = $('boot2');
    function ready() { if (b2 && b2.parentNode) { b2.parentNode.removeChild(b2); } }
    if (!accts.length) { ready(); showScreen(LOGIN, {}); return; }
    var lastKey = store.get('v4_cur', ''), first = accts[0];
    for (var i = 0; i < accts.length; i++) { if (srcKey(accts[i]) === lastKey) { first = accts[i]; } }
    login(first, function () { store.set('v4_cur', SRC); ready(); showScreen(MAIN); openView(0); setTimeout(function upd() { if (bgBusy()) { setTimeout(upd, 60000); return; } checkUpdate(false); }, 8000); setTimeout(function fab() { if (bgBusy()) { setTimeout(fab, 60000); return; } fabSnapshot(); }, 12000); },
      function (e) { ready(); showScreen(LOGIN, {}); $('lgMsg').innerHTML = esc(e); $('lgH').value = first.host; $('lgU').value = first.user; $('lgP').value = first.pass; });
  }
  var _login = login;
  login = function (a, ok, fail) { _login(a, function () { store.set('v4_cur', SRC); ok(); }, fail); };

  /* la página de arranque (boot.js) carga este archivo cuando el cuerpo ya existe */
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init, false); } else { init(); }
  window.YarcoTV = { version: VERSION, state: function () { return { screen: SCR === MAIN ? 'main' : SCR === DETS ? 'det' : SCR === PLS ? 'pl' : SCR === LOGIN ? 'login' : '?', view: NAV[MAIN.view].id, zone: MAIN.zone, w2: esWebOS2, subs: { on: SUBS.on, off: SUBS.off, n: SUBS.list.length }, pl: PL ? { w2: [PL.w2url, PL.w2final, Object.keys(PL.w2tried || {}).length, PL.ui, PL.seq], seekingFlag: !!PL.isSeeking, started: PL.started, live: PL.live, hud: PL.hud, zone: PL.zone, acc: PL.acc, url: PL.urls && PL.urls[PL.ui] ? 'ok' : '' } : null }; } };
}());
