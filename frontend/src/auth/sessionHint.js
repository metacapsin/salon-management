// "Pichli baar is browser me login tha ya nahi" ka chhota flag. Isme koi token ya secret nahi hota.
//
// Kyun: login cookie HttpOnly he, JS use dekh nahi sakta. Isliye page khulte hi hum server se poochte the,
// aur logout hone par server 401 deta tha jo Chrome console me red error ban jaata tha.
// Ab: flag '0' ho (pichli baar login nahi tha) to server ko poochte hi nahi.
//
// Flag na ho (naya browser ya purana version) to pehle ki tarah ek baar poochte hain; jawab ke baad flag set ho jaata he.
// Flag galat bhi ho jaye to nuksaan nahi: '1' ho aur cookie khatam ho to bas ek 401 aata he aur flag '0' ho jaata he.
// Dusre tab me login karne par wo tab flag '1' kar deta he.

const KEYS = { staff: 'glamora.hint.staff', customer: 'glamora.hint.customer' }

export function shouldCheckSession(kind) {
  try {
    return localStorage.getItem(KEYS[kind]) !== '0'
  } catch {
    return true // localStorage band he (private window): pehle jaisa hi chalao
  }
}

export function rememberSession(kind, loggedIn) {
  try {
    localStorage.setItem(KEYS[kind], loggedIn ? '1' : '0')
  } catch {
    // koi baat nahi
  }
}
