(function (root, factory) {
  if (typeof module === 'object') module.exports = factory();
  else root.FocusStore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LIKE_LIMIT = 50;
  const DEPOSIT_LIMIT = 2;
  const seeds = [
    ['self', '自己', '把一点时间和心力留给自己。'],
    ['parents', '爸爸妈妈', '在忙碌的日子里，也抽空问问他们近况。'],
    ['pride', '傲慢', '想证明自己比别人强的时候。'],
    ['envy', '嫉妒', '看到别人拥有自己也想要的东西时。'],
    ['anger', '暴怒', '怒气上来，想立刻发作的时候。'],
    ['sloth', '懒惰', '明知该开始，却一直往后拖的时候。'],
    ['greed', '贪婪', '已经有了，还是想再多拿一点的时候。'],
    ['gluttony', '暴食', '已经吃饱，却还想继续吃的时候。'],
    ['desire', '欲念', '被一时的渴望牵着走的时候。'],
  ];
  function focus(state) {
    if (!state.focus) {
      state.focus = {
        items: seeds.map(([id, name, bio], index) => ({
          id: 'focus-' + id, name, bio, avatar: '', likes: 0,
          kind: index < 2 ? 'investment' : 'consumption', followed: index < 2,
        })),
        likesDay: '', likesToday: 0,
      };
    }
    return state.focus;
  }

  const focusEntryKinds = ['focusDeposit', 'focusSpend', 'focusWithdrawal'];

  function totals(entries, day, dayKey, id) {
    const result = { invested: 0, vault: 0, depositsToday: 0 };
    for (const entry of entries) {
      if (entry.itemId !== id || !focusEntryKinds.includes(entry.kind)) continue;
      if (entry.kind !== 'focusWithdrawal') result.invested -= entry.cents;
      if (entry.kind !== 'focusSpend') result.vault -= entry.cents;
      if (entry.kind === 'focusDeposit' && dayKey(entry.at) === day) result.depositsToday++;
    }
    return result;
  }

  function create({ read, mutate, makeId, balance, dayKey, now, append }) {
    function change(id, operation) {
      return mutate(state => {
        const data = focus(state);
        const index = data.items.findIndex(item => item.id === id);
        if (index === -1) throw Error('找不到这个关注项');
        return operation(data.items[index], data, index, state);
      });
    }
    function bioText(input) {
      const value = String(input ?? '').trim();
      if (value.length > 160) throw Error('简介最多 160 字');
      return value;
    }

    return {
      focusOverview() {
        const state = read();
        const { items, likesDay, likesToday } = focus(state);
        const day = dayKey(now());
        return {
          balance: balance(state) / 100, likeLimit: LIKE_LIMIT, depositLimit: DEPOSIT_LIMIT,
          likesToday: likesDay === day ? likesToday : 0,
          items: items.map(item => {
            const summary = totals(state.entries, day, dayKey, item.id);
            return { ...item, initial: Array.from(item.name)[0],
              invested: summary.invested / 100, vault: summary.vault / 100,
              depositsToday: summary.depositsToday };
          }),
        };
      },
      addFocus(input) {
        return mutate(state => {
          const name = String(input.name ?? '').trim();
          if (!name || name.length > 24) throw Error('名称需为 1–24 字');
          if (!['investment', 'consumption'].includes(input.kind)) throw Error('请选择投资型或消费型');
          const item = { id: makeId(state, 'focus'), name, bio: bioText(input.bio),
            avatar: '', likes: 0, kind: input.kind, followed: true };
          focus(state).items.push(item);
          return item;
        });
      },
      editFocusBio(id, text) {
        return change(id, item => { item.bio = bioText(text); });
      },
      setFocusAvatar(id, avatar) {
        return change(id, item => {
          const previous = item.avatar;
          item.avatar = avatar;
          return previous;
        });
      },
      toggleFocus(id) {
        return change(id, (item, data, index) => {
          item.followed = !item.followed;
          if (!item.followed) {
            data.items.splice(index, 1);
            data.items.push(item);
          }
        });
      },
      moveFocus(id, direction) {
        return change(id, (item, { items }, index) => {
          if (!['top', 'up', 'down'].includes(direction)) throw Error('无法调整顺序');
          const next = direction === 'top' ? 0 : direction === 'up'
            ? Math.max(0, index - 1) : Math.min(items.length - 1, index + 1);
          if (next !== index) {
            items.splice(index, 1);
            items.splice(next, 0, item);
          }
        });
      },
      likeFocus(id) {
        return change(id, (item, data) => {
          const today = dayKey(now());
          if (data.likesDay !== today) {
            data.likesDay = today;
            data.likesToday = 0;
          }
          if (data.likesToday >= LIKE_LIMIT) throw Error('今天已点赞 50 次');
          data.likesToday++;
          item.likes++;
        });
      },
      fundFocus(id, amount) {
        if (amount !== 1 && amount !== 2) throw Error('每次请投 1 或 2 币');
        return change(id, (item, _data, _index, state) => {
          const cents = amount * 100;
          const investment = item.kind === 'investment';
          if (investment && totals(state.entries, dayKey(now()), dayKey, id).depositsToday >= DEPOSIT_LIMIT) {
            throw Error('这个小金库今天已投币 2 次');
          }
          if (balance(state) < cents) throw Error('可用余额不足');
          return append(state, item, investment ? 'focusDeposit' : 'focusSpend', -cents);
        });
      },
      withdrawFocus(id) {
        return change(id, (item, _data, _index, state) => {
          if (item.kind !== 'investment') throw Error('消费型关注项无法取回硬币');
          const { vault } = totals(state.entries, dayKey(now()), dayKey, id);
          if (vault <= 0) throw Error('小金库里还没有硬币');
          return append(state, item, 'focusWithdrawal', vault);
        });
      },
    };
  }

  return { create };
});
