# Tests start with today's daily reward already claimed, so the reward popup doesn't cover the screen.
NODAILY = """try { const d = new Date(), y = '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  const v = JSON.parse(localStorage.getItem('msj1') || 'null') || {u: 1, s: {}, b: {}, inv: {radar: 2, light: 1, bomb: 1, shield: 1}, coins: 150};
  if (!v.daily) v.daily = {last: y, streak: 1}; if (!v.hero) v.hero = 'ivy'; v.signup = 1; localStorage.setItem('msj1', JSON.stringify(v)); } catch (e) {}"""
