/* Public admission information, keyed by catalogue ID and intake, never by a guessed university.
   Do not add contact details, applicant records, internal notes, or commercial terms here. */
(() => {
  'use strict';
  const fallback = {
    documents: 'Нет подтверждённого списка документов.',
    language: 'Нет подтверждённого языкового требования.',
    education: 'Нет подтверждённого требования к образованию.',
    age: 'Нет подтверждённого возрастного диапазона.',
    deadline: 'Нет подтверждённого срока подачи.'
  };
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
  function field(label, value) {
    return '<div class="admit-field"><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }
  function section(p) {
    const a = get(p);
    const fields = [['Требования к языку', a.language], ['Образование', a.education],
      ['Возраст', a.age], ['Срок подачи', a.deadline]];
    const confirmed = fields.filter(([, value]) => value);
    const missing = fields.filter(([, value]) => !value).map(([label]) => label.toLowerCase());
    if (!a.docs.length) missing.unshift('список документов');
    const docs = a.docs.length
      ? '<h4>Документы</h4><ul class="admit-docs">' + a.docs.map(d => '<li>' + esc(d) + '</li>').join('') + '</ul>'
      : '';
    const src = a.url ? '<p class="admit-source"><a href="'+esc(a.url)+'" target="_blank" rel="noopener noreferrer">'+esc(a.label)+'</a></p>' : '';
    return '<section class="admit-box" aria-label="Что нужно для поступления"><h3>Что нужно для поступления</h3>' +
      docs + (confirmed.length ? '<dl class="admit-facts">'+confirmed.map(([label, value]) => field(label, value)).join('')+'</dl>' : '') +
      (a.note ? '<p class="admit-note">' + esc(a.note) + '</p>' : '') +
      (missing.length ? '<p class="admit-unconfirmed">Для этого набора пока нет подтверждённых данных: ' + esc(missing.join(', ')) + '.</p>' : '') +
      src + '</section>';
  }
  globalThis.MotivatorAdmissions = Object.freeze({facts, section});
})();
