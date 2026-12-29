/**
 * [mis-mejoras] La puerta del espacio del profesor. La web es estática y su código es público: esto evita que el
 * alumnado entre sin querer, pero NO protege información privada. No pongas aquí notas, nombres ni datos personales.
 *
 * Para cambiar la contraseña, calcula otro resumen y pégalo en PASSWORD_HASH:
 * node -e 'console.log(require("crypto").pbkdf2Sync("NUEVA","layerling-profesor",200000,32,"sha256").toString("hex"))'
 */
const USER = "admin";
const SALT = "layerling-profesor";
const ROUNDS = 200_000;
const PASSWORD_HASH = "3c698859de05e5c4ba7ac0b5c66ec28442ebf66c7e62fc5968c584365c2c76e2";
const SESSION_KEY = "layerling.teacher";

async function passwordHash(password: string) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", bytes.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes.encode(SALT), iterations: ROUNDS }, key, 256);
  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function teacherLogin(user: string, password: string): Promise<boolean> {
  return (await passwordHash(password)) === PASSWORD_HASH && user.trim().toLowerCase() === USER;
}

/** Entrar vale hasta cerrar la pestaña del navegador. */
export function teacherSignedIn(): boolean {
  try { return window.sessionStorage.getItem(SESSION_KEY) === "1"; } catch { return false; }
}

export function rememberTeacher(signedIn: boolean) {
  try {
    if (signedIn) window.sessionStorage.setItem(SESSION_KEY, "1");
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch { /* Sin almacenamiento, hay que entrar cada vez. */ }
}
