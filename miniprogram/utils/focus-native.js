const habit = require('./habit-store');
const createPage = require('./focus-controller');
const shareHome = require('./share-home');

module.exports = function focusNative(wx) {
  const routes = {
    coin: '/pages/index/index', turn: '/pages/turn-page/turn-page', habits: '/pages/habits/habits',
  };
  const prefix = () => wx.env.USER_DATA_PATH + '/focus-avatar-';

  function chooseAvatar() {
    return new Promise((resolve, reject) => wx.chooseMedia({
      count: 1, mediaType: ['image'], sourceType: ['album'], sizeType: ['compressed'],
      success({ tempFiles }) {
        const tempFilePath = tempFiles?.[0]?.tempFilePath;
        if (!tempFilePath) return reject(Error('读取所选图片失败'));
        const extension = tempFilePath.match(/\.[a-z0-9]{2,5}$/i)?.[0] || '';
        const filePath = prefix() + Date.now() + '-' + Math.random().toString(36).slice(2) + extension;
        wx.getFileSystemManager().saveFile({
          tempFilePath, filePath,
          success: ({ savedFilePath }) => resolve(savedFilePath || filePath),
          fail: () => reject(Error('图片保存失败，请检查本机存储空间')),
        });
      },
      fail(error) {
        if (error.errMsg?.includes('cancel')) resolve(null);
        else reject(Error('相册未打开，请检查权限后重试'));
      },
    }));
  }

  const page = createPage({
    read: () => wx.getStorageSync(habit.KEY),
    write: value => wx.setStorageSync(habit.KEY, value),
    navigate: tab => wx.redirectTo({ url: routes[tab] }),
    chooseAvatar,
    discardAvatar(path) {
      if (path.startsWith(prefix())) wx.getFileSystemManager().unlink({ filePath: path, fail() {} });
    },
  });
  const show = page.onShow;
  page.onShow = function () {
    const menu = wx.getMenuButtonBoundingClientRect?.();
    const status = (wx.getWindowInfo?.() || wx.getSystemInfoSync?.())?.statusBarHeight || 0;
    const bottom = Math.max(menu?.bottom || 0, status);
    this.setData({ headerStyle: bottom ? 'padding-top:' + (bottom + 10) + 'px;' : '' });
    show.call(this);
  };
  page.onShareAppMessage = shareHome;
  delete page.setData;
  return page;
};
