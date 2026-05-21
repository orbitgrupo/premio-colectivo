const USER_ID_KEY = 'userId';

const UserSession = {
  getUserId() {
    let id = localStorage.getItem(USER_ID_KEY);
    if (!id) {
      id = 'usr_' + Math.random().toString(36).substring(2, 12) + Date.now().toString(36).slice(-4);
      localStorage.setItem(USER_ID_KEY, id);
    }
    return id;
  },

  setUserId(id) {
    localStorage.setItem(USER_ID_KEY, id);
  }
};
