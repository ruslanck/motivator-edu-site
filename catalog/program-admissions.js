/* Public admission information, keyed by catalogue ID and intake, never by a guessed university.
   Do not add contact details, applicant records, internal notes, or commercial terms here. */
(() => {
  'use strict';
  const fallback = {
    documents: 'Список документов в источнике не указан.',
    language: 'Не указано в источнике.',
    education: 'Не указано в источнике.',
    age: 'Не указано в источнике.',
    deadline: 'Не указано в источнике.'
  };
  const trustLabels = {confirmed:'Подтверждено источником',derived:'Расчёт каталога',reference:'Справочно, каталог',missing:'Не указано в источнике',check:'Требует проверки'};
  function badge(status) {
    const key = Object.hasOwn(trustLabels, status) ? status : 'missing';
    return '<span class="trust trust--' + key + '" title="' + esc(trustLabels[key]) + '">' + esc(key === 'confirmed' ? 'Подтверждено' : key === 'derived' ? 'Расчёт' : key === 'reference' ? 'Справочно' : key === 'check' ? 'Проверить' : 'Не указано') + '</span>';
  }
  const jlu = {
    docs: ['Копия страницы паспорта с фотографией.', 'Нотариально заверенный аттестат, выписка с оценками.', 'Медицинская форма для иностранных абитуриентов.'],
    foot: 'Это основные документы. Полный список указан в приложении к объявлению вуза.',
    lang: 'Тест по китайскому определяет группу. Минимальный балл HSK для подачи не указан.',
    url: 'https://cie.jlu.edu.cn/info/1079/3797.htm', label: 'Объявление Цзилиньского университета'
  };
  const mining = {
    docs: ['Фото и страница загранпаспорта с данными (срок действия паспорта не менее года).', 'Аттестат или диплом и полная выписка с оценками.', 'Медицинская форма, справка об отсутствии судимости и выписка из банка с остатком от 20 000 юаней. Эти три документа должны быть выданы в последние 6 месяцев.', 'До 18 лет: документы об опеке в Китае по перечню университета.'],
    foot: 'Документы на другом языке сопровождаются нотариальным переводом на китайский или английский.',
    url: 'https://sac.cumt.edu.cn/en/info/1006/1322.htm', label: 'Требования Китайского горно-технологического университета'
  };
  const northeastern = {
    docs: ['Фото; копии страницы паспорта с данными и пустой страницы.', 'Цветные сканы аттестата или диплома и выписки с оценками.', 'Анкета, учебный план от 800 слов, медицинская форма и справка об отсутствии судимости.', 'До 18 лет: гарантийные документы по формам университета.'],
    foot: 'Для тех, кто уже находится в Китае, действуют дополнительные условия. Уточните полный перечень для своей ситуации.',
    url: 'https://studyinneu.neu.edu.cn/html/article_content/202512/5D49E2897AF14F23B3960C0882CE4F15.shtml',
    label: 'Правила приёма Северо-Восточного университета'
  };
  const intake2027 = {
    '69126': jlu, '69127': jlu,
    '68701': {...mining, lang: 'Курс для начинающих. HSK 3 здесь цель обучения, а не требование для подачи.'},
    '68702': {...mining, docs: [...mining.docs, 'Действующий сертификат HSK 3.'], lang: 'Для поступления нужен действующий сертификат HSK 3. HSK 4 является целью курса.'},
    '69137': {
      docs: ['Паспорт, фото и документ об образовании с оценками.', 'Медицинская форма и справка об отсутствии судимости (действительны 6 месяцев).'],
      foot: 'Для тех, кто уже учился на языковых курсах в Китае, вуз также указывает свидетельство об окончании и посещаемость не ниже 90 %. Проверьте ограничения в объявлении.',
      url: 'https://sie.zjgsu.edu.cn/gjen/2131/list.psp', label: 'Объявление Чжэцзянского университета Гуншан'
    },
    '76104': {
      docs: ['В общей инструкции языковой программы перечислены анкета и копия паспорта.', 'Если вам нет 18 лет, по условиям карточки требуется гарантийное письмо.'],
      foot: 'Уточните полный пакет именно для набора весны 2027 года.',
      url: 'https://studyheu.hrbeu.edu.cn/en/Admission/Chinese_Language_Program.htm', label: 'Инструкция Харбинского инженерного университета'
    },
    '68625': northeastern,
    '68626': northeastern
  };
  function note(p) {
    return /^(весна 2027|spring 2027|2027 spring)$/i.test(String(p.intake || '').trim()) && Object.hasOwn(intake2027, p.id)
      ? intake2027[p.id] : {};
  }
  const esc = text => String(text ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const dateFmt = new Intl.DateTimeFormat('ru-RU', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'});
  const chinaDateFmt = new Intl.DateTimeFormat('en-CA', {year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Shanghai'});
  const yearPlural = new Intl.PluralRules('ru');
  function age(p) {
    const lo = Number.isInteger(p.minAge) ? p.minAge : null, hi = Number.isInteger(p.maxAge) ? p.maxAge : null;
    if(lo !== null && hi !== null) return lo + '–' + hi + ' ' + ({one:'год',few:'года',other:'лет',many:'лет'}[yearPlural.select(hi)] || 'лет');
    const end = lo ?? hi;
    return end === null ? '' : (lo !== null ? 'от ' : 'до ') + end + (yearPlural.select(end) === 'one' ? ' года' : ' лет');
  }
  function deadline(iso) {
    if(typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
    const date = new Date(iso + 'T12:00:00Z');
    if(!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== iso) return '';
    return iso < chinaDateFmt.format(new Date()) ? dateFmt.format(date) + ' (срок прошёл)' : dateFmt.format(date);
  }
  const clean = v => typeof v === 'string' ? v.trim() : '';
  function sourceURL(v) {
    try {
      const url = new URL(v);
      return url.protocol === 'https:' && !url.username && !url.password &&
        !/(?:studyinchinaglobal|jodaedu)/i.test(url.hostname) ? url.href : '';
    } catch { return ''; }
  }
  function get(p) {
    const info = note(p);
    const docs = Array.isArray(p.admissionDocs) ? p.admissionDocs.map(clean).filter(Boolean) : [];
    const direct = sourceURL(clean(p.admissionSource));
    return {
      docs: docs.length ? docs : info.docs || [],
      language: clean(p.languageRequirement) || info.lang || '',
      education: clean(p.educationNote), age: age(p), deadline: deadline(p.deadline),
      note: clean(p.admissionNote) || info.foot || '',
      url: direct || sourceURL(info.url),
      label: direct ? 'Правила на сайте университета' : info.label || 'Правила на сайте университета'
    };
  }
  function facts(p) {
    const a = get(p);
    return {
      documents: a.docs.length ? a.docs.join(' ') : fallback.documents,
      language: a.language || fallback.language, education: a.education || fallback.education,
      age: a.age || fallback.age, deadline: a.deadline || fallback.deadline
    };
  }
  function field(label, value, status) {
    return '<div class="admit-field"><dt><span>' + esc(label) + '</span>' + badge(status) + '</dt><dd>' + esc(value) + '</dd></div>';
  }
  function section(p) {
    const a = get(p), trust = p.trust || {}, st = key => Object.hasOwn(trust, key) ? trust[key] : 'missing';
    const languageStatus = clean(p.languageRequirement) ? st('languageRequirement') : (a.language ? 'reference' : 'missing');
    const docsStatus = Array.isArray(p.admissionDocs) && p.admissionDocs.some(clean) ? st('admissionDocs') : (a.docs.length ? 'reference' : 'missing');
    const fields = [['Требования к языку', a.language || fallback.language, languageStatus], ['Образование', a.education || fallback.education, st('educationNote')],
      ['Возраст', a.age || fallback.age, st('age')], ['Срок подачи', a.deadline || fallback.deadline, st('deadline')]];
    const docs = a.docs.length
      ? '<h4><span>Документы</span>' + badge(docsStatus) + '</h4><ul class="admit-docs">' + a.docs.map(d => '<li>' + esc(d) + '</li>').join('') + '</ul>'
      : '<h4><span>Документы</span>' + badge('missing') + '</h4><p class="admit-unconfirmed">' + esc(fallback.documents) + '</p>';
    const noteStatus = clean(p.admissionNote) ? st('admissionNote') : (a.note ? 'reference' : 'missing');
    const src = a.url ? '<p class="admit-source">' + badge('reference') + ' <a href="'+esc(a.url)+'" target="_blank" rel="noopener noreferrer">'+esc(a.label)+'</a></p>' : '';
    return '<section class="admit-box" aria-label="Что нужно для поступления"><h3>Что нужно для поступления</h3>' +
      docs + '<dl class="admit-facts">' + fields.map(([label, value, status]) => field(label, value, status)).join('') + '</dl>' +
      (a.note ? '<p class="admit-note">' + badge(noteStatus) + ' ' + esc(a.note) + '</p>' : '') +
      src + '</section>';
  }
  globalThis.MotivatorAdmissions = Object.freeze({facts, section});
})();
