// 反馈管理页。能不能看，由 CloudKit 的 Developer 角色决定，这个页面本身不保密，也不存任何反馈。
// 反馈是别人写的内容：只用 textContent 显示，绝不当成 HTML。
(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const CONFIG = window.ADMIN_CONFIG || {}
  const KINDS = { content: '字义 / 组词 / 例句', pinyin: '拼音或读音', stroke: '笔顺或字形', bug: '功能出错', purchase: '购买', idea: '建议' }
  const PAGE = 50
  const filter = { state: 'open', kind: '', character: '' }
  let db, items = [], cursor = null, generation = 0

  function el(tag, className, text) {
    const e = document.createElement(tag)
    if (className) e.className = className
    if (text !== undefined) e.textContent = text
    if (tag === 'button') e.type = 'button'
    return e
  }

  function say(text, isError = false) {
    $('message').textContent = text
    $('message').hidden = !text
    $('message').className = isError ? 'error' : ''
  }

  function explain(error) {
    const code = error && (error.ckErrorCode || error.serverErrorCode || error.code)
    if (/ACCESS_DENIED|PERMISSION/.test(code)) return '这个账户没有权限。只有 Developer 角色能看反馈。'
    if (/AUTHENTICATION|NOT_AUTHENTICATED/.test(code)) return '登录已失效，请重新登录。'
    if (/CONFLICT|SERVER_RECORD_CHANGED/.test(code)) return '别处刚改过这一条，请刷新后再改。'
    if (/NETWORK|THROTTLED|TRY_AGAIN/.test(code)) return '连不上 iCloud，请稍后再试。'
    return 'iCloud 出错了' + (code ? `（${code}）` : '') + '，请稍后再试。'
  }

  /// CloudKit JS 出错时有时不抛出，而是放在 response.errors 里
  function check(response) {
    if (response.hasErrors) throw response.errors[0]
    return response
  }

  // 处理状态另存一种记录，发反馈的人看不到。编号和反馈对应，一条反馈只有一个
  const statusName = feedback => 'status-' + feedback.recordName

  async function loadStatuses(records) {
    if (!records.length) return new Map()
    // 没处理过的反馈没有这个记录，取不到是正常的；其他错误要报出来
    const response = await db.fetchRecords(records.map(statusName))
    const real = (response.errors || []).find(e => !/NOT_FOUND|UNKNOWN_ITEM/.test(e.ckErrorCode || e.serverErrorCode))
    if (real) throw real
    return new Map((response.records || []).filter(r => r.fields).map(r => [r.recordName, r]))
  }

  async function load(reset) {
    const mine = reset ? ++generation : generation
    $('reload').disabled = $('more').disabled = true
    if (reset) say('正在读取……')
    try {
      const options = { resultsLimit: PAGE }
      if (!reset && cursor) options.continuationMarker = cursor
      const response = check(await db.performQuery({
        recordType: 'Feedback', sortBy: [{ systemFieldName: 'createdTimestamp', ascending: false }]
      }, options))
      const statuses = await loadStatuses(response.records)
      if (mine !== generation) return
      const fresh = response.records.map(record => ({ record, status: statuses.get(statusName(record)) || null }))
      const known = new Set(reset ? [] : items.map(i => i.record.recordName))
      items = (reset ? [] : items).concat(fresh.filter(i => !known.has(i.record.recordName)))
      cursor = response.moreComing ? response.continuationMarker : null
      say('')
      $('panel').hidden = false
      render()
    } catch (error) {
      if (mine !== generation) return
      console.error(error)
      say(explain(error), true)
    } finally {
      if (mine === generation) $('reload').disabled = $('more').disabled = false
    }
  }

  const value = (record, key) => (record && record.fields[key] ? record.fields[key].value : undefined)
  const isDone = item => value(item.status, 'done') === 1

  function render() {
    const shown = items.filter(i =>
      (filter.state === 'all' || isDone(i) === (filter.state === 'done')) &&
      (!filter.kind || value(i.record, 'kind') === filter.kind) &&
      (!filter.character || value(i.record, 'character') === filter.character))
    const open = items.filter(i => !isDone(i)).length
    $('count').textContent = `已读取 ${items.length} 条，未处理 ${open} 条，这里显示 ${shown.length} 条` + (cursor ? '。还有更早的没读取。' : '')
    $('list').replaceChildren(...shown.map(card))
    if (!shown.length) $('list').append(el('li', '', items.length ? '没有符合条件的反馈。' : '还没有反馈。'))
    $('more').hidden = !cursor
  }

  function card(item) {
    const { record } = item
    const li = el('li')
    const head = el('div', 'head')
    const character = value(record, 'character')
    if (character) head.append(el('span', 'ch', character))
    const kind = value(record, 'kind')
    head.append(el('strong', '', KINDS[kind] || kind || '未分类'))
    const created = record.created && record.created.timestamp
    if (created) head.append(el('time', 'time', new Date(created).toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })))
    li.append(head, el('div', 'report', value(record, 'report') || '（空）'))

    const status = el('span', 'status')
    status.setAttribute('role', 'status')
    const note = el('textarea')
    note.rows = 1
    note.maxLength = 1000
    note.placeholder = '备注，只有你能看到'
    note.setAttribute('aria-label', '备注')
    // 没存的备注留在 item 里，列表重画也不丢
    note.value = item.draft ?? value(item.status, 'note') ?? ''
    note.oninput = () => { item.draft = note.value }
    const saveNote = el('button', '', '存备注')
    const toggle = el('button', isDone(item) ? '' : 'done', isDone(item) ? '改回未处理' : '标记已处理')
    const remove = el('button', 'danger', '删除')

    const busy = on => [saveNote, toggle, remove].forEach(b => { b.disabled = on })
    const run = async (work, done) => {
      busy(true)
      status.className = 'status'
      status.textContent = '正在保存……'
      try { await work(); done() } catch (error) {
        console.error(error)
        status.className = 'status error'
        status.textContent = explain(error)
      } finally { busy(false) }
    }
    const save = isNowDone => async () => {
      const update = { recordType: 'FeedbackStatus', recordName: statusName(record), fields: { done: { value: isNowDone ? 1 : 0 }, note: { value: note.value.trim() } } }
      if (item.status) update.recordChangeTag = item.status.recordChangeTag
      item.status = check(await db.saveRecords([update])).records[0]
      item.draft = undefined
    }
    saveNote.onclick = () => run(save(isDone(item)), () => { status.textContent = '备注已保存' })
    toggle.onclick = () => run(save(!isDone(item)), render)

    const actions = el('div', 'actions')
    const normal = [toggle, status, remove]
    remove.onclick = () => {
      const yes = el('button', 'danger yes', '确定删除'), no = el('button', 'no', '取消')
      no.onclick = () => { actions.replaceChildren(...normal); remove.focus() }
      yes.onclick = () => {
        actions.replaceChildren(...normal)
        run(async () => {
          // 先删反馈；状态记录没删掉也只是多一条没用的记录
          check(await db.deleteRecords([record.recordName]))
          if (item.status) await db.deleteRecords([item.status.recordName]).catch(console.error)
        }, () => { items = items.filter(i => i !== item); render() })
      }
      // “删除”原来的位置换成“取消”，免得在“删除”上连点两下就真的删了
      actions.replaceChildren(no, el('span', '', '删除后不能恢复。'), yes)
      no.focus()
    }
    actions.append(...normal)
    const noteRow = el('div', 'note')
    noteRow.append(note, saveNote)
    li.append(noteRow, actions)
    return li
  }

  function setUpFilters() {
    $('kind').append(new Option('全部', ''), ...Object.entries(KINDS).map(([k, t]) => new Option(t, k)))
    $('kind').onchange = e => { filter.kind = e.target.value; render() }
    $('character').oninput = e => { filter.character = e.target.value.trim(); render() }
    document.querySelectorAll('[data-state]').forEach(b => {
      b.onclick = () => {
        filter.state = b.dataset.state
        document.querySelectorAll('[data-state]').forEach(o => o.setAttribute('aria-pressed', String(o === b)))
        render()
      }
    })
    $('reload').onclick = () => load(true)
    $('more').onclick = () => load(false)
  }

  function signedOut() {
    generation++
    items = []
    cursor = null
    $('panel').hidden = true
    $('list').replaceChildren()
    say('请用你的 Apple 账户登录。\n只有加进 Developer 角色的账户能看到反馈。')
  }

  async function start() {
    const live = CONFIG.environment === 'production'
    $('env').textContent = live ? '正式环境' : '开发环境'
    $('env').className = live ? 'live' : ''
    setUpFilters()
    if (!window.CloudKit) return say('苹果的 CloudKit 没有加载出来，请检查网络后刷新。', true)
    if (!CONFIG.apiToken) return say('还没有填访问令牌（config.js）。', true)
    CloudKit.configure({
      containers: [{
        containerIdentifier: 'iCloud.com.kidsaigame101.zizipad',
        environment: live ? 'production' : 'development',
        apiTokenAuth: {
          apiToken: CONFIG.apiToken,
          persist: true,
          signInButton: { id: 'apple-sign-in-button', theme: 'black' },
          signOutButton: { id: 'apple-sign-out-button', theme: 'black' }
        }
      }]
    })
    const container = CloudKit.getDefaultContainer()
    db = container.publicCloudDatabase
    const watch = user => {
      if (user) {
        load(true)
        container.whenUserSignsOut().then(() => watch(null))
      } else {
        signedOut()
        container.whenUserSignsIn().then(watch, error => { console.error(error); say(explain(error), true) })
      }
    }
    try { watch(await container.setUpAuth()) } catch (error) {
      console.error(error)
      say(explain(error), true)
    }
  }
  start()
})()
