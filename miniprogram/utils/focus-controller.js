(function (root, factory) {
  if (typeof module === 'object') module.exports = factory(require('./habit-store'));
  else root.FocusPage = factory(root.HabitStore);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (habit) {
  'use strict';

  const avatarTones = {
    'focus-self': 'pink',
    'focus-parents': 'sky',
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
        headerStyle: '', sortMode: false,
      },
      setData(patch) { Object.assign(this.data, patch); },
      refresh(patch = {}) {
        try {
          const view = getStore().focusOverview();
          view.items = view.items.map(item => ({
            ...item,
            avatar: brokenAvatars.has(item.avatar) ? '' : item.avatar,
            avatarTone: avatarTones[item.id] || (item.kind === 'investment' ? 'sky' : 'peach'),
          }));
          this.setData({ ...view, error: '', ...patch });
        } catch (error) {
          this.setData({ error: error.message, ...patch });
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
      closeDialog() { this.setData({ dialog: '', formError: '' }); },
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
      fund(e) {
        const { id, amount } = e.currentTarget.dataset;
        perform(this, s => s.fundFocus(id, Number(amount)));
      },
      withdraw(e) { perform(this, s => s.withdrawFocus(e.currentTarget.dataset.id)); },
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
