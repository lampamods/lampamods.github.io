"use strict";

(function () {
  if(window.torrentstyles_plugin_ready) return;
  window.torrentstyles_plugin_ready = true;

  var Lampa = window.Lampa;
  var Started = false;
  var ScriptUrl = document.currentScript && document.currentScript.src;
  var Prefix = 'torrentstyles_';
  var Results = new WeakMap();
  var Audio = new WeakMap();
  var Icons = {
    seeds: '<path d="m5 12 7-7 7 7M12 19V5"/>',
    grabs: '<path d="M12 5v14m7-7-7 7-7-7"/>',
    bitrate: '<path d="M15.6 2.7a10 10 0 1 0 5.7 5.7M13.4 10.6 19 5"/><circle cx="12" cy="12" r="2"/>',
    size: '<path d="M2.3 13.6 5.8 5a2 2 0 0 1 1.9-1.3h8.6A2 2 0 0 1 18.2 5l3.5 8.6"/><rect x="2" y="12" width="20" height="8" rx="2.5"/><path d="M6 16h.01M10 16h.01"/>'
  };
  var Codecs = {
    ac3: 'AC3', eac3: 'E-AC3', aac: 'AAC', aac_lc: 'AAC-LC', dts: 'DTS',
    dts_hd_ma: 'DTS-HD MA', dts_hd_hr: 'DTS-HD HR', dts_x: 'DTS:X', truehd: 'TrueHD',
    flac: 'FLAC', opus: 'Opus', vorbis: 'Vorbis', pcm: 'PCM', mp3: 'MP3', mpeg_audio: 'MPEG'
  };
  var Disc = /(?:^|[\s._\-\[(/])(?:blu[\s._-]?ray|bdmv|bd[\s._-]?(?:25|50|66|100|disc)|uhd[\s._-]?bd)(?=$|[\s._\-\])/,])/i;
  var SingleFile = /(?:^|[\s._\-\[(/])(?:(?:bd|blu[\s._-]?ray)[\s._-]?remux|remux|b[dr][\s._-]?rip)(?=$|[\s._\-\])/,])/i;

  function Translate(key) {
    return Lampa.Lang.translate(Prefix + key);
  }

  function RegisterMetadata() {
    if(!ScriptUrl || !Lampa.Plugins) return;
    function Normalize(url) {
      var link = document.createElement('a');
      link.href = url;
      return link.href.split(/[?#]/)[0].replace(/\/$/, '');
    }

    var url = Normalize(ScriptUrl);
    var changed = false;
    var metadata = {name: 'TorrentStyles', author: '@XEGARE', descr: Translate('description')};
    Lampa.Plugins.get().forEach(function (plugin) {
      if(Normalize(plugin.url) !== url) return;
      Object.keys(metadata).forEach(function (key) {
        if(!plugin[key]) {
          plugin[key] = metadata[key];
          changed = true;
        }
      });
    });
    if(changed) Lampa.Plugins.save();
  }

  function RegisterSettings() {
    Lampa.Lang.add({
      torrentstyles_title: {ru: 'Оформление торрентов', en: 'Torrent styles'},
      torrentstyles_description: {ru: 'Цветные метки и значки в списке торрентов, фильтры по аудиокодекам и дискам Blu-ray', en: 'Colored badges and icons in torrent lists, audio codec and Blu-ray disc filters'},
      torrentstyles_colors: {ru: 'Цветные метки', en: 'Colored badges'},
      torrentstyles_colors_hint: {ru: 'Выделять цветом число сидов и пиров, битрейт и размер раздачи', en: 'Highlight seed and peer counts, bitrate and size'},
      torrentstyles_labels: {ru: 'Подписи к показателям', en: 'Metric labels'},
      torrentstyles_text: {ru: 'Текст', en: 'Text'},
      torrentstyles_both: {ru: 'Значки и текст', en: 'Icons and text'},
      torrentstyles_icons: {ru: 'Значки', en: 'Icons'},
      torrentstyles_bitrate: {ru: 'Показывать битрейт', en: 'Show bitrate'},
      torrentstyles_audio: {ru: 'Показывать аудиокодеки', en: 'Show audio codecs'},
      torrentstyles_audio_hint: {ru: 'Если парсер передаёт данные ffprobe, на карточке появятся метки аудиодорожек', en: 'Show codec badges when the parser provides ffprobe data'},
      torrentstyles_discs: {ru: 'Скрывать диски Blu-ray', en: 'Hide Blu-ray discs'},
      torrentstyles_discs_hint: {ru: 'Скрывать образы и папки дисков, оставляя Remux, BDRip и BRRip', en: 'Hide disc images and folders, keeping Remux, BDRip and BRRip'},
      torrentstyles_hide: {ru: 'Скрывать', en: 'Hide'},
      torrentstyles_show: {ru: 'Показывать', en: 'Show'},
      torrentstyles_codecs: {ru: 'Аудиокодеки', en: 'Audio codecs'},
      torrentstyles_any: {ru: 'Любой', en: 'Any'},
      torrentstyles_count: {ru: 'В {0} из {1} проверенных раздач', en: 'In {0} of {1} verified torrents'},
      torrentstyles_unknown: {ru: 'Не проверено', en: 'Unverified'},
      torrentstyles_include: {ru: 'Показывать раздачи без данных об аудио', en: 'Include torrents without audio data'},
      torrentstyles_reset: {ru: 'Сбросить аудиокодеки', en: 'Reset audio codecs'},
      torrentstyles_empty: {ru: 'Нет данных об аудиокодеках', en: 'No audio codec data'}
    });

    Lampa.SettingsApi.addComponent({
      component: 'torrentstyles',
      name: Translate('title'),
      icon: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16M4 12h7M4 19h7M18 10v10m-4-4 4 4 4-4"/></svg>'
    });

    function Add(key, initial, hint, values) {
      var param = {name: Prefix + key, type: values ? 'select' : 'trigger', default: initial, values: values};
      var field = {name: Translate(key), description: hint ? Translate(key + '_hint') : ''};
      Lampa.SettingsApi.addParam({component: 'torrentstyles', param: param, field: field, onChange: key === 'discs' ? RefreshActive : UpdateStyles});
    }

    Add('colors', true, true);
    Add('labels', 'icons', false, {text: Translate('text'), both: Translate('both'), icons: Translate('icons')});
    Add('bitrate', true, false);
    Add('audio', true, true);
    Add('discs', false, true);
  }

  function UpdateStyles() {
    var body = $(document.body);
    var mode = Lampa.Storage.field(Prefix + 'labels');
    body.toggleClass('torrentstyles-colors', Lampa.Storage.field(Prefix + 'colors'));
    body.toggleClass('torrentstyles-nobitrate', !Lampa.Storage.field(Prefix + 'bitrate'));
    body.toggleClass('torrentstyles-noaudio', !Lampa.Storage.field(Prefix + 'audio'));
    body.toggleClass('torrentstyles-icons', mode === 'icons');
    body.toggleClass('torrentstyles-text', mode === 'text');
  }

  function AddStyles() {
    var css = [
      '.torrent-list .torrentstyles-icon{width:1.1em;height:1.1em;margin-right:.25em;flex:none}',
      '.torrent-list .torrentstyles-label{font-style:normal}',
      '.torrentstyles-nobitrate .torrent-list .torrent-item__bitrate{display:none}',
      '.torrentstyles-summary{max-width:22em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.torrentstyles-text .torrentstyles-icon,.torrentstyles-icons .torrentstyles-label,.torrentstyles-noaudio .torrentstyles-codec,.torrentstyles-noaudio .torrentstyles-onlyaudio,.torrent-item__ffprobe > .torrentstyles-codec:before{display:none}',
      '.torrentstyles-colors .torrent-list .torrentstyles-value{display:inline-block;border:.1em solid;border-radius:.5em;padding:.2em .45em;font-size:.9em;font-weight:700;font-variant-numeric:tabular-nums}',
      '.torrent-list .torrent-item__details .torrentstyles-metric{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle}',
      '.torrent-list .torrentstyles-codec{font-weight:600;background:rgba(0,122,255,.2)}',
      '.torrent-list .torrentstyles-match{color:#34c759;box-shadow:inset 0 0 0 .1em currentColor;background:rgba(52,199,89,.2)}',
      '.torrent-list .torrentstyles-unknown{color:rgba(255,255,255,.65);border:.1em dashed;background:none}'
    ];
    var colors = {red: '255,59,48', orange: '255,149,0', yellow: '255,204,0', green: '52,199,89', blue: '0,122,255'};
    Object.keys(colors).forEach(function (key) {
      var selector = '.torrentstyles-colors .torrent-list .torrentstyles-' + key;
      css.push(selector + '{color:rgb(' + colors[key] + ')}' + selector + '.torrentstyles-value{background:rgba(' + colors[key] + ',.14)}');
    });
    $('<style>').text(css.join('\n')).appendTo(document.head);
    UpdateStyles();
  }

  function Color(name, value) {
    if(name === 'seeds') return value < 5 ? 'red' : value < 10 ? 'orange' : value < 20 ? 'yellow' : 'green';
    if(name === 'grabs') return 'blue';
    if(value < 50) return 'green';
    if(value < (name === 'size' ? 100 : 75)) return 'yellow';
    return value <= (name === 'size' ? 200 : 100) ? 'orange' : 'red';
  }

  function RenderMetrics(item, element, liveonly) {
    var names = liveonly ? ['seeds', 'grabs'] : Object.keys(Icons);
    names.forEach(function (name) {
      var field = item.find('.torrent-item__' + name);
      var size = name === 'size';
      var metric = size ? field : field.children('span').first();
      if(!metric.length || metric.children('.torrentstyles-icon').length) return;
      if(liveonly && name === 'seeds') metric.removeClass('torrentstyles-red torrentstyles-orange torrentstyles-yellow torrentstyles-green');
      var value = size ? Number(element.Size) / 1073741824 : parseFloat(metric.text().replace(',', '.'));
      if(size ? value > 0 : !isNaN(value)) metric.addClass('torrentstyles-value torrentstyles-' + Color(name, value));
      if(!size && !liveonly) field.contents().filter(function () { return this.nodeType === 3; }).wrap('<i class="torrentstyles-label"></i>');
      metric.addClass('torrentstyles-metric').prepend('<svg class="torrentstyles-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + Icons[name] + '</svg>');
    });
  }

  function Classify(stream) {
    var name = String(stream.codec_name || '').toLowerCase().trim();
    var longname = String(stream.codec_long_name || '').toLowerCase();
    var tags = stream.tags || {};
    var profile = (stream.profile || '') + ' ' + (tags.title || tags.handler_name || '');
    if(/^(ac3|ac-3)$/.test(name)) return ['ac3'];
    if(/^(eac3|e-ac-3|ec-3)$/.test(name)) return ['eac3'];
    if(name === 'aac' || name === 'aac_latm') {
      var lc = /\blc\b/i.test(profile) && !/he-?aac|sbr|\bps\b|aac\s*plus/i.test(profile);
      return lc ? ['aac', 'aac_lc'] : ['aac'];
    }
    if(name === 'dts' || name === 'dca') {
      var bitrate = parseInt(stream.bit_rate || tags.BPS || tags['BPS-eng'] || tags['BPS-rus'], 10);
      if(/dts[:\- ]?x\b/i.test(profile)) return ['dts_x'];
      if(/hd[- .]?ma\b|master\s*audio|\bxll\b/i.test(profile)) return ['dts_hd_ma'];
      if(/hd[- .]?hra?\b|high\s*resolution/i.test(profile)) return ['dts_hd_hr'];
      if(/^s(16|24|32)p?$/.test(stream.sample_fmt)) return ['dts_hd_ma'];
      if(stream.sample_fmt === 'fltp' && bitrate > 1600000) return ['dts_hd_hr'];
      return ['dts'];
    }
    if(name === 'truehd' || name === 'mlp') return ['truehd'];
    if(/^(flac|opus|vorbis)$/.test(name)) return [name];
    if(/^pcm(_|$)/.test(name) || /^pcm /.test(longname)) return ['pcm'];
    if(/^mp3(float|adu|on4)?$/.test(name)) return ['mp3'];
    if(/^mp[12](float)?$/.test(name) || /mpeg audio layer [12]\b/.test(longname)) return ['mpeg_audio'];
    return [];
  }

  function Analyze(element) {
    if(Audio.has(element)) return Audio.get(element);
    var info = {verified: false, codecs: [], unknown: []};
    var streams = Array.isArray(element.ffprobe) ? element.ffprobe : [];
    streams.forEach(function (stream) {
      if(!stream || stream.codec_type !== 'audio') return;
      info.verified = true;
      var ids = Classify(stream);
      var name = String(stream.codec_name || stream.codec_long_name || '').toUpperCase();
      if(!ids.length && name && info.unknown.indexOf(name) < 0) info.unknown.push(name);
      ids.forEach(function (id) {
        if(info.codecs.indexOf(id) < 0) info.codecs.push(id);
      });
    });
    Audio.set(element, info);
    return info;
  }

  function Selected() {
    var ids = Lampa.Storage.get(Prefix + 'selected', '[]');
    return Array.isArray(ids) ? ids.filter(function (id) { return Object.prototype.hasOwnProperty.call(Codecs, id); }) : [];
  }

  function RenderAudio(item, element) {
    var row = item.find('.torrent-item__ffprobe');
    if(!row.length || row.children('.torrentstyles-codec').length) return;
    var info = Analyze(element);
    var selected = Selected();
    var empty = !row.children().length;
    function Badge(label, extra) {
      $('<div class="torrentstyles-codec"></div>').text(label).addClass(extra).appendTo(row);
    }

    info.codecs.forEach(function (id) {
      Badge(Codecs[id], selected.indexOf(id) >= 0 ? 'torrentstyles-match' : '');
    });
    if(!info.codecs.length && info.unknown.length) Badge(info.unknown.join(', '), '');
    if(!info.verified && selected.length) Badge(Translate('unknown'), 'torrentstyles-unknown');
    if(row.children().length) row.removeClass('hide').toggleClass('torrentstyles-onlyaudio', empty);
  }

  function Filter(list) {
    var discs = Lampa.Storage.field(Prefix + 'discs');
    var selected = Selected();
    var include = Lampa.Storage.get(Prefix + 'include', true);
    if(!discs && !selected.length) return list;
    return list.filter(function (element) {
      if(discs && Disc.test(element.Title) && !SingleFile.test(element.Title)) return false;
      if(!selected.length) return true;
      var info = Analyze(element);
      if(!info.verified) return include;
      return info.codecs.some(function (id) { return selected.indexOf(id) >= 0; });
    });
  }

  function Summary(ids) {
    var names = ids.slice(0, 3).map(function (id) { return Codecs[id]; });
    return names.join(', ') + (ids.length > 3 ? ' +' + (ids.length - 3) : '');
  }

  function Active() {
    var active = Lampa.Activity.active();
    return active && active.component === 'torrents' && active.activity && active.activity.component;
  }

  function Refresh(component) {
    if(Results.has(component)) component.applyFilter();
  }

  function RefreshActive() {
    Refresh(Active());
  }

  function RegisterFilters() {
    var Torrents = Lampa.Component.get('torrents');
    if(!Torrents) return;
    Lampa.Component.add('torrents', function (object) {
      var component = new Torrents(object);
      if(!component.parse || !component.filtred || !component.selectedFilter || !component.applyFilter) return component;
      var parse = component.parse;
      var filter = component.filtred;
      var selected = component.selectedFilter;
      var refresh = component.refreshSeeds;
      var destroy = component.destroy;
      var destroyed = false;

      // Lampa replaces the span contents, so restore the icons and recalculate the seed color.
      component.refreshSeeds = function () {
        refresh.apply(component, arguments);
        component.render().find('.torrent-item').each(function () {
          var item = $(this);
          var element = item.data('torrent');
          if(element && element.LiveSeeds !== undefined) RenderMetrics(item, element, true);
        });
      };

      // Lampa calls Parser.get synchronously inside parse and keeps the response in a closure.
      component.parse = function () {
        var get = Lampa.Parser.get;
        Lampa.Parser.get = function (params, complete, error) {
          if(params !== object) return get.apply(this, arguments);
          return get.call(this, params, function (data) {
            if(destroyed) return;
            Results.set(component, data);
            complete(data);
          }, function (message) {
            if(!destroyed) error(message);
          });
        };
        try {
          return parse.apply(component, arguments);
        } finally {
          Lampa.Parser.get = get;
        }
      };

      // Keep the full sorted list available to Lampa for pagination, reset and subsequent sorts.
      component.filtred = function () {
        var data = Results.get(component);
        if(!data) return filter.apply(component, arguments);
        var list = data.Results;
        try {
          data.Results = Filter(list);
          return filter.apply(component, arguments);
        } finally {
          data.Results = list;
        }
      };

      component.selectedFilter = function () {
        selected.apply(component, arguments);
        var button = component.render().find('.filter--filter > div');
        var codecs = Summary(Selected());
        var hide = Lampa.Storage.field(Prefix + 'discs');
        button.toggleClass('torrentstyles-summary', !!codecs || hide);
        if(!codecs && !hide) return;
        var labels = [button.text(), codecs];
        if(hide) labels.push('Blu-ray · ' + Translate('hide'));
        var text = labels.filter(Boolean).join(', ');
        button.text(text).toggleClass('hide', !text);
      };

      component.destroy = function () {
        destroyed = true;
        Results.delete(component);
        return destroy.apply(component, arguments);
      };
      return component;
    });
    Lampa.Select.listener.follow('preshow', ExtendMenu);
  }

  function OpenCodecs(component, back) {
    var list = Results.get(component).Results;
    var selected = Selected();
    var counts = {};
    var verified = 0;
    list.forEach(function (element) {
      var info = Analyze(element);
      if(info.verified) verified++;
      info.codecs.forEach(function (id) { counts[id] = (counts[id] || 0) + 1; });
    });

    var items = [
      {title: Translate('include'), subtitle: Translate('unknown') + ' · ' + (list.length - verified), checkbox: true, checked: Lampa.Storage.get(Prefix + 'include', true)},
      {title: Translate('reset')},
      {title: Translate('codecs'), separator: true}
    ];
    var ids = Object.keys(Codecs).filter(function (id) { return counts[id] || selected.indexOf(id) >= 0; });
    ids.sort(function (a, b) { return (counts[b] || 0) - (counts[a] || 0); });
    ids.forEach(function (id) {
      items.push({
        title: Codecs[id],
        subtitle: Translate('count').replace('{0}', counts[id] || 0).replace('{1}', verified),
        checkbox: true,
        checked: selected.indexOf(id) >= 0,
        codec: id
      });
    });
    if(!ids.length) items.push({title: Translate('empty'), noenter: true});

    Lampa.Select.show({
      title: Translate('codecs'),
      items: items,
      onCheck: function (item) {
        if(item.codec) {
          var checked = items.filter(function (entry) { return entry.codec && entry.checked; });
          Lampa.Storage.set(Prefix + 'selected', checked.map(function (entry) { return entry.codec; }));
        }
        else Lampa.Storage.set(Prefix + 'include', item.checked);
        Refresh(component);
      },
      onSelect: function () {
        Lampa.Storage.set(Prefix + 'selected', []);
        Refresh(component);
        if(Results.has(component)) OpenCodecs(component, back);
      },
      onBack: back
    });
  }

  function ExtendMenu(event) {
    var menu = event.active;
    if(!menu || !Array.isArray(menu.items)) return;
    var component = Active();
    if(!Results.has(component)) return;
    var quality = menu.items.findIndex(function (item) { return item.stype === 'quality'; });
    if(quality < 0 || !menu.items.some(function (item) { return item.stype === 'voice'; })) return;

    function Back() {
      if(Results.has(component)) Lampa.Select.show(menu);
    }

    var audio = {title: Translate('codecs'), subtitle: Summary(Selected()) || Translate('any'), noselect: true, onSelect: function () { OpenCodecs(component, Back); }};
    var hide = Lampa.Storage.field(Prefix + 'discs');
    var discs = {
      title: Translate('discs'),
      subtitle: Translate(hide ? 'hide' : 'show'),
      noselect: true,
      onSelect: function () {
        Lampa.Select.show({
          title: Translate('discs'),
          items: [{title: Translate('show'), selected: !hide, value: false}, {title: Translate('hide'), subtitle: Translate('discs_hint'), selected: hide, value: true}],
          onSelect: function (item) {
            Lampa.Storage.set(Prefix + 'discs', item.value);
            Refresh(component);
            Back();
          },
          onBack: Back
        });
      }
    };

    // Work on a copy because Lampa reuses its filter items when reopening the menu.
    menu.items = menu.items.slice();
    if(menu.torrentstyles) menu.items.splice(quality + 1, 2, audio, discs);
    else {
      menu.items.splice(quality + 1, 0, audio, discs);
      menu.torrentstyles = true;
      var select = menu.onSelect;
      menu.onSelect = function (item) {
        if(item.reset) {
          Lampa.Storage.set(Prefix + 'selected', []);
          Lampa.Storage.set(Prefix + 'include', true);
          Lampa.Storage.set(Prefix + 'discs', false);
        }
        return select.apply(this, arguments);
      };
    }
  }

  function Start() {
    if(Started) return;
    Started = true;
    RegisterSettings();
    RegisterMetadata();
    AddStyles();
    RegisterFilters();
    Lampa.Listener.follow('torrent', function (event) {
      if(event.type !== 'render' || !event.item || !event.element) return;
      RenderMetrics(event.item, event.element);
      RenderAudio(event.item, event.element);
    });
  }

  if(window.appready) Start();
  else Lampa.Listener.follow('app', function (event) {
    if(event.type === 'ready') Start();
  });
})();
