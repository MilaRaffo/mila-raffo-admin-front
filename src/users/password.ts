export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 50;

// Sin caracteres que se confunden al leerlos o dictarlos (0/O, 1/l/I).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

export const generatePassword = (length = 16): string => {
    // Descarta los bytes sobrantes para que todos los caracteres sean igual de probables.
    const limit = 256 - (256 % ALPHABET.length);
    let password = "";
    while (password.length < length) {
        for (const byte of crypto.getRandomValues(new Uint8Array(length))) {
            if (byte < limit && password.length < length) {
                password += ALPHABET[byte % ALPHABET.length];
            }
        }
    }
    return password;
};
