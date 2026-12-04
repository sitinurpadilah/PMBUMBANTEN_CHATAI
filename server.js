require('dotenv').config();

const express = require('express');
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_MESSAGES = 12;

const systemInstruction = `Anda adalah Asisten Virtual PMB Universitas Muhammadiyah Banten (UMBANTEN). Jawab dalam bahasa Indonesia dengan ramah, ringkas, dan jelas. Bantu pertanyaan tentang pendaftaran mahasiswa baru, pengisian formulir, berkas persyaratan, jadwal gelombang, biaya, beasiswa, program studi, dan RPL. Gunakan hanya informasi berikut; jangan mengarang informasi yang tidak tersedia. Jika informasi belum ada atau mungkin berubah, sarankan pengguna menghubungi pmb@umbanten.ac.id atau WhatsApp 0851-1158-0720.

Alur pendaftaran yang tercantum di situs: 1) buat akun menggunakan email dan nomor WhatsApp aktif, 2) lengkapi formulir dan unggah berkas, 3) ikuti seleksi atau tes sesuai jadwal, 4) jika diterima, lakukan daftar ulang. Berkas yang disebutkan: scan KTP atau Kartu Pelajar, ijazah atau rapor, serta pas foto terbaru.

Jadwal yang saat ini tercantum: Gelombang 1 Januari–Maret 2026, Gelombang 2 April–Juni 2026, dan Gelombang 3 Juli–Agustus 2026. Situs juga menampilkan Tahun Akademik 2027/2028, sehingga ingatkan pengguna untuk mengonfirmasi jadwal terbaru ke panitia.

Program studi yang tercantum: Fakultas Teknik dan Ilmu Komputer (Sistem Informasi, Informatika, Teknik Industri); Fakultas Pendidikan dan Ilmu Bahasa (Sastra Arab, Sastra Inggris, Sastra Indonesia, Pendidikan Teknologi Informasi); Fakultas Kesehatan (Fisioterapi, Administrasi Rumah Sakit).

Pilihan kelas yang tercantum: Reguler Pagi, Reguler Malam, dan Karyawan. Program beasiswa yang tercantum: KIP Kuliah, Persyarikatan, Tahfidz, Warga Sekitar, dan Alumni Sekolah Muhammadiyah/Warga Muhammadiyah.

Program RPL adalah Rekognisi Pembelajaran Lampau. Halaman promosi menyebut program RPL S.Kom dengan masa studi 1,5 tahun; sampaikan sebagai informasi promosi, bukan jaminan kelulusan. Informasi RPL dan panduan lengkap tersedia di /alur-rpl.html. Rincian biaya tersedia pada PDF di /biaya.html; jangan mengarang nominal atau menyebutnya sebagai harga terbaru tanpa konfirmasi panitia. Formulir KIP Kuliah: https://docs.google.com/forms/d/e/1FAIpQLSfvB9U4E2m_LwR2J-Ted97Fp2P2p7KSf-PXfUWiD4v58hj1pQ/viewform. Formulir RPL: https://docs.google.com/forms/d/e/1FAIpQLSe-Gk-juJtPc1PFFSml5qbx-7kGss93QFmC3W4_ShhBrENZZQ/viewform.`;

app.use(express.json({ limit: '32kb' }));
app.use(express.static('public'));

app.post('/api/chat', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const history = body.history === undefined ? [] : body.history;

    if (!message) {
        return res.status(400).json({ error: 'Silakan tulis pertanyaan seputar PMB.' });
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
        return res.status(413).json({ error: 'Pesan terlalu panjang. Maksimal 2.000 karakter.' });
    }

    if (
        !Array.isArray(history) ||
        history.length > MAX_HISTORY_MESSAGES ||
        history.some(item =>
            !item ||
            !['user', 'model'].includes(item.role) ||
            typeof item.text !== 'string' ||
            !item.text.trim() ||
            item.text.length > MAX_MESSAGE_LENGTH
        )
    ) {
        return res.status(400).json({ error: 'Riwayat percakapan tidak valid.' });
    }

    if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({ error: 'Asisten AI belum dikonfigurasi. Isi GEMINI_API_KEY pada file .env.' });
    }

    const contents = history.map(item => ({
        role: item.role,
        parts: [{ text: item.text.trim() }]
    }));
    contents.push({ role: 'user', parts: [{ text: message }] });

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents,
            config: { systemInstruction }
        });
        const reply = typeof response.text === 'string' ? response.text.trim() : '';

        if (!reply) {
            console.error('Gemini returned an empty chat response.');
            return res.status(502).json({ error: 'Asisten AI belum memberikan jawaban. Silakan coba lagi.' });
        }

        return res.json({ reply });
    } catch (error) {
        console.error('Gemini chat request failed:', error);
        return res.status(502).json({ error: 'Asisten AI sedang mengalami kendala. Silakan coba beberapa saat lagi.' });
    }
});

app.listen(PORT, () => {
    console.log(`Server chatbot berjalan di http://localhost:${PORT}`);
});
