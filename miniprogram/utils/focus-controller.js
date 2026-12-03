(function (root, factory) {
  if (typeof module === 'object') module.exports = factory(require('./habit-store'), require('./focus-store'));
  else root.FocusPage = factory(root.HabitStore, root.FocusStore);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (habit, focus) {
  'use strict';

  const avatarTones = {
    'focus-self': 'pink',
    'focus-dad': 'sky',
    'focus-mom': 'rose',
    'focus-pride': 'lilac',
    'focus-envy': 'mint',
    'focus-anger': 'coral',
    'focus-sloth': 'periwinkle',
    'focus-greed': 'amber',
    'focus-gluttony': 'peach',
    'focus-desire': 'orchid',
  };

  return function create(platform) {
    let store;
    let unloaded = false;
    const brokenAvatars = new Set();
    const getStore = () => store || (store = habit.createStore(platform));
    const emptyForm = () => ({ id: '', name: '', bio: '', kind: '' });
    const emptyNotes = () => ({ noteTarget: null, noteDraft: '', notes: [], allNotes: [] });

    function perform(page, action, patch = {}) {
      try {
        action(getStore());
        page.refresh(patch);
      } catch (error) {
        page.setData({ error: error.message });
      }
    }

    return {
      data: {
        items: [], balance: null, likesToday: 0, likeLimit: 50, depositLimit: 2,
        dialog: '', form: emptyForm(), formError: '', error: '', avatarBusy: false,
        fundTarget: null, fundAmount: 0, fundAtLimit: false,
        ...emptyNotes(),
        totalNoteCount: 0,
        noteLimit: focus.NOTE_LIMIT,
        investmentLockText: '投资型需等待 ' + focus.INVESTMENT_LOCK_DAYS + ' 天后方可提取，越攒越有成就感。',
        headerStyle: '', sortMode: false,
      },
      setData(patch) { Object.assign(this.data, patch); },
      refresh(patch = {}) {
        try {
          const dialog = patch.dialog ?? this.data.dialog;
          const view = getStore().focusOverview({ includeNotes: dialog === 'allNotes' });
          view.items = view.items.map(item => ({
            ...item,
            avatar: brokenAvatars.has(item.avatar) ? '' : item.avatar,
            avatarTone: avatarTones[item.id] || (item.kind === 'investment' ? 'sky' : 'peach'),
          }));
          if (dialog === 'allNotes') {
            const profiles = new Map(view.items.map(item => [item.id, item]));
            view.allNotes = view.allNotes.map(note => {
              const { name, avatar, initial, avatarTone } = profiles.get(note.focusId);
              return { ...note, name, avatar, initial, avatarTone };
            });
          }
          if (dialog === 'fund') {
            const target = view.items.find(item => item.id === (patch.fundTarget ?? this.data.fundTarget)?.id);
            if (!target) {
              this.setData({ ...view, ...patch, dialog: '', fundTarget: null, error: '这个关注项已不存在' });
              return;
            }
            const { id, name, kind, depositsToday } = target;
            const amount = patch.fundAmount ?? this.data.fundAmount;
            this.setData({
              ...view, error: '', ...patch,
              fundTarget: { id, name, kind, depositsToday },
              fundAmount: amount <= view.balance ? amount : 0,
              fundAtLimit: kind === 'investment' && depositsToday >= view.depositLimit,
            });
            return;
          }
          this.setData({ ...view, error: '', ...patch });
        } catch (error) {
          this.setData({ error: error.message });
        }
      },
      onShow() { this.refresh(); },
      onUnload() { unloaded = true; },
      toggleSortMode() { this.setData({ sortMode: !this.data.sortMode }); },
      openHelp() { this.setData({ dialog: 'help' }); },
      openAdd() { this.setData({ dialog: 'add', form: emptyForm(), formError: '' }); },
      openBio(e) {
        const item = this.data.items.find(row => row.id === e.currentTarget.dataset.id);
        if (item) this.setData({ dialog: 'bio', form: { ...item }, formError: '' });
      },
      closeDialog() {
        this.setData({ dialog: '', formError: '', fundTarget: null, fundAmount: 0, fundAtLimit: false, ...emptyNotes() });
      },
      stop() {},
      editField(e) {
        const { field } = e.currentTarget.dataset;
        if (field === 'name' || field === 'bio') this.setData({
          form: { ...this.data.form, [field]: e.detail.value }, formError: '',
        });
      },
      chooseKind(e) {
        this.setData({ form: { ...this.data.form, kind: e.currentTarget.dataset.kind }, formError: '' });
      },
      saveForm() {
        const { form, dialog } = this.data;
        try {
          if (dialog === 'add') getStore().addFocus(form);
          else if (dialog === 'bio') getStore().editFocusBio(form.id, form.bio);
          else return;
          this.refresh({ dialog: '', formError: '' });
        } catch (error) {
          this.setData({ formError: error.message });
        }
      },
      toggleFollow(e) { perform(this, s => s.toggleFocus(e.currentTarget.dataset.id)); },
      move(e) {
        const { id, direction } = e.currentTarget.dataset;
        perform(this, s => s.moveFocus(id, direction));
      },
      like(e) { perform(this, s => s.likeFocus(e.currentTarget.dataset.id)); },
      openFund(e) {
        const { id } = e.currentTarget.dataset;
        this.refresh({ dialog: 'fund', fundTarget: { id }, fundAmount: 1, formError: '' });
      },
      chooseFundAmount(e) {
        const amount = Number(e.currentTarget.dataset.amount);
        if (this.data.dialog === 'fund' && (amount === 1 || amount === 2) && amount <= this.data.balance) {
          this.setData({ fundAmount: amount, formError: '' });
        }
      },
      confirmFund() {
        const { dialog, fundTarget, fundAmount, fundAtLimit } = this.data;
        if (dialog !== 'fund' || !fundAmount || fundAtLimit) return;
        try {
          getStore().fundFocus(fundTarget.id, fundAmount);
        } catch (error) {
          this.setData({ formError: error.message });
          this.refresh();
          return;
        }
        this.refresh({ dialog: '', fundTarget: null, fundAmount: 0, fundAtLimit: false, formError: '' });
      },
      openAllNotes() { this.refresh({ dialog: 'allNotes' }); },
      openNotes(e) {
        const item = this.data.items.find(row => row.id === e.currentTarget.dataset.id);
        if (!item) return;
        const { id, name } = item;
        try {
          const notes = getStore().focusNotes(id);
          this.setData({ dialog: 'notes', noteTarget: { id, name }, notes, noteDraft: '', formError: '', error: '' });
        } catch (error) {
          this.setData({ error: error.message });
        }
      },
      editNote(e) { this.setData({ noteDraft: e.detail.value, formError: '' }); },
      saveNote() {
        const { dialog, noteTarget, noteDraft } = this.data;
        if (dialog !== 'notes') return;
        try {
          getStore().addFocusNote(noteTarget.id, noteDraft);
        } catch (error) {
          this.setData({ formError: error.message });
          return;
        }
        try {
          this.refresh({ notes: getStore().focusNotes(noteTarget.id), noteDraft: '', formError: '' });
        } catch (error) {
          this.setData({ noteDraft: '', formError: error.message });
        }
      },
      avatarError(e) {
        const { id, src } = e.currentTarget.dataset;
        if (!src || !this.data.items.some(item => item.id === id && item.avatar === src)) return;
        brokenAvatars.add(src);
        this.refresh();
      },
      async changeAvatar(e) {
        if (this.data.avatarBusy) return;
        const { id } = e.currentTarget.dataset;
        this.setData({ avatarBusy: true, error: '' });
        let chosen;
        let previous;
        try {
          chosen = await platform.chooseAvatar();
          if (!chosen) return;
          if (unloaded) {
            platform.discardAvatar?.(chosen);
            return;
          }
          previous = getStore().setFocusAvatar(id, chosen);
        } catch (error) {
          if (chosen) platform.discardAvatar?.(chosen);
          if (!unloaded) this.setData({ error: '头像未更换。' + error.message });
          return;
        } finally {
          if (!unloaded) this.setData({ avatarBusy: false });
        }
        if (previous && previous !== chosen) platform.discardAvatar?.(previous);
        this.refresh();
      },
      nav(e) {
        const { tab } = e.currentTarget.dataset;
        if (['coin', 'turn', 'habits'].includes(tab)) platform.navigate(tab);
      },
    };
  };
});
