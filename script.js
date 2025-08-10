// Utility: Convert text to ArrayBuffer
function strToBuffer(str) {
    return new TextEncoder().encode(str);
}

// Utility: Convert ArrayBuffer to Base64
function bufferToBase64(buffer) {
    let binary = '';
    let bytes = new Uint8Array(buffer);
    let len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// Utility: Convert Base64 to ArrayBuffer
function base64ToBuffer(base64) {
    let binary = atob(base64);
    let bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
}

// Derive AES key from password
async function getKey(password) {
    let enc = new TextEncoder();
    let keyMaterial = await window.crypto.subtle.importKey(
        "raw",
        enc.encode(password),
        { name: "PBKDF2" },
        false,
        ["deriveKey"]
    );

    return window.crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: enc.encode("aes-gcm-salt"),
            iterations: 100000,
            hash: "SHA-256"
        },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
    );
}

document.getElementById("encryptBtn").addEventListener("click", async () => {
    let message = document.getElementById("message").value;
    let password = document.getElementById("key").value;
    if (!message || !password) {
        alert("Please enter both message and secret key.");
        return;
    }

    let iv = window.crypto.getRandomValues(new Uint8Array(12));
    let key = await getKey(password);

    let encrypted = await window.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        strToBuffer(message)
    );

    let result = bufferToBase64(iv) + ":" + bufferToBase64(encrypted);
    document.getElementById("output").value = result;
});

document.getElementById("decryptBtn").addEventListener("click", async () => {
    let encryptedData = document.getElementById("message").value;
    let password = document.getElementById("key").value;
    if (!encryptedData || !password) {
        alert("Please enter both encrypted text and secret key.");
        return;
    }

    try {
        let [ivBase64, cipherBase64] = encryptedData.split(":");
        let iv = base64ToBuffer(ivBase64);
        let cipher = base64ToBuffer(cipherBase64);

        let key = await getKey(password);
        let decrypted = await window.crypto.subtle.decrypt(
            { name: "AES-GCM", iv: new Uint8Array(iv) },
            key,
            cipher
        );

        document.getElementById("output").value = new TextDecoder().decode(decrypted);
    } catch (e) {
        alert("Decryption failed. Wrong key or corrupted data.");
    }
});