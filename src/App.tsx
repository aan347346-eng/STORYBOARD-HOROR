/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { FileText, MessageSquare, Copy, Check, Loader2, Sparkles, AlertCircle, Play, Download } from 'lucide-react';
import { Document, Packer, Paragraph, TextRun } from 'docx';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [activeTab, setActiveTab] = useState<'script' | 'prompt'>('script');
  
  // Script Form State
  const [title, setTitle] = useState('');
  const [sourceName, setSourceName] = useState('');
  const [location, setLocation] = useState('');
  const [exampleLink, setExampleLink] = useState('');
  
  // Generated Content State
  const [script, setScript] = useState('');
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  const [prompts, setPrompts] = useState<string[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [error, setError] = useState('');

  const handleGenerateScript = async () => {
    setIsGeneratingScript(true);
    setError('');
    try {
      const promptText = `Kamu adalah seorang podcaster horor Indonesia yang sedang bercerita langsung ke penonton. Gaya bahasamu SANGAT SANTAI, KASUAL, TIDAK FORMAL, dan SANGAT INTERAKTIF. Jangan seperti membaca buku, tapi seperti ngobrol langsung dengan teman.
Tugasmu adalah menulis naskah cerita horor SANGAT PANJANG dan SANGAT REALISTIS berdasarkan input berikut:
Judul: ${title || 'Bebas, buatkan judul yang menyeramkan'}
Nama Narasumber: ${sourceName || 'Bebas, karang nama yang cocok'}
Lokasi: ${location || 'Bebas, pilih lokasi angker di Indonesia'}
Referensi Gaya Cerita (Link): ${exampleLink || 'Gunakan gaya penceritaan horor interaktif'}

ATURAN SANGAT PENTING:
1. GAYA BAHASA & INTERAKSI: Gunakan bahasa lisan sehari-hari (kasual, santai, tidak kaku). Sering-sering berinteraksi dengan penonton menggunakan sapaan "Beb". Lemparkan pertanyaan retoris untuk memancing imajinasi mereka. Contoh: "Coba Beb bayangin...", "Menurut Beb, wajar nggak sih?", "Sumpah Beb, merinding banget kalau inget itu.", "Masih berani dengerin kan Beb?". Bikin penonton merasa sedang duduk bareng kamu.
2. DURASI & PANJANG CERITA: Cerita harus SANGAT PANJANG dan mendetail (minimal 1500 kata). Jangan terburu-buru. Bangun suasana secara perlahan dari kejadian normal sehari-hari hingga eskalasi teror yang memuncak.
3. REALISME: Buat cerita serealistis mungkin. Gunakan detail sensorik (bau melati yang tiba-tiba nyengat, hawa dingin yang nusuk ke tulang, suara langkah kaki diseret). Reaksi narasumber harus natural: awalnya denial/mencoba logis, lalu panik, sampai akhirnya pasrah ketakutan.
4. SAPAAN WAJIB: Selalu gunakan "Beb" untuk menyapa penonton. JANGAN gunakan "Wak", "Guys", "Teman-teman", "Boy", atau sapaan lainnya.
5. FORMAT: Output HANYA berisi narasi murni yang akan dibacakan oleh aktor.
6. TANPA KETERANGAN: JANGAN ADA keterangan gestur (seperti [tersenyum]), intonasi (seperti [berbisik]), efek suara, atau arahan kamera. Murni teks paragraf demi paragraf.
7. ALUR & ENDING: Pastikan cerita bikin penasaran terus sampai akhir. Berikan ending yang gantung, membekas, atau bikin penonton overthinking sebelum tidur.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: promptText,
      });

      if (response.text) {
        setScript(response.text);
      }
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan saat membuat skrip.');
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const handleGeneratePrompts = () => {
    if (!script.trim()) {
      setError('Skrip masih kosong. Buat skrip terlebih dahulu.');
      return;
    }
    
    const words = script.trim().split(/\s+/);
    const generatedChunks: string[] = [];
    let currentChunk: string[] = [];

    for (let i = 0; i < words.length; i++) {
      currentChunk.push(words[i]);

      const reachedMax = currentChunk.length === 21;
      const inRangeAndSentenceEnd = currentChunk.length >= 18 && words[i].match(/[.,!?]$/);
      const isLastWord = i === words.length - 1;

      if (reachedMax || inRangeAndSentenceEnd || isLastWord) {
        generatedChunks.push(currentChunk.join(' '));
        currentChunk = [];
      }
    }

    const introText = " Halo Beb. Apa kabar? Semoga sehat selalu ya. Terimakasih sudah klik untuk nonton video kali ini. Malam ini aku akan bawain cerita,";
    const promptTemplate = (content: string) => `PERINTAH WAJIB : JADIKAN GAMBAR INI MENJADI RUJUKAN UTAMA TANPA MERUBAH APAPUN! Aktor berbicara dalam bahasa Indonesia : "${content}" Berikan gestur dan ekspresi yang sesuai dengan apa yang diucapkan oleh actor saat berbicara, dan sangat ekspresif! Penyesuaian Tempo Bicara (WAJIB!) : Sesuaikan tempo bicara dengan jumlah kata yang dia ucapkan agar menjadi maksimal 8 detik. Berikan akhir ucapan yang pas!. kisaran jumlah kata antara 18-21 kata PERINTAH AUDIO (WAJIB!) : Pastikan kualitas audio yang dihasilkan sama seperti video sebelumnya. Perintah Kamera (WAJIB!) : Kamera diam tidak bergerak, tidak ada efek zoom, kamera fix, tidak ada efek video apapun. Perintah Backsound (WAJIB! ) : JANGAN BERIKAN BACKSOUND ATAU AUDIO APAPUN! Perintah Subtitle (WAJIB!) : JANGAN BERIKAN SUBTITLE APAPUN.`;

    const introPrompt = promptTemplate(introText);
    const mappedPrompts = generatedChunks.map(chunk => promptTemplate(` ${chunk},`));
    
    setPrompts([introPrompt, ...mappedPrompts]);
  };

  useEffect(() => {
    if (activeTab === 'prompt' && script && prompts.length === 0) {
      handleGeneratePrompts();
    }
  }, [activeTab]);

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const downloadScriptWord = async () => {
    if (!script.trim()) return;

    const doc = new Document({
      sections: [
        {
          properties: {},
          children: script.split('\n').map(line => 
            new Paragraph({
              children: [new TextRun(line)],
              spacing: { after: 200 },
            })
          ),
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title || 'Skrip_Horor'}.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadPromptsWord = async () => {
    if (prompts.length === 0) return;

    const children = prompts.map((prompt, index) => {
      return new Paragraph({
        children: [
          new TextRun({ text: `Prompt ${index + 1}:`, bold: true }),
          new TextRun({ text: `\n${prompt}` }),
        ],
        spacing: { after: 400 },
      });
    });

    const doc = new Document({
      sections: [
        {
          properties: {},
          children: children,
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Prompts_${title || 'Horor'}.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30">
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center gap-3">
          <Sparkles className="w-6 h-6 text-emerald-500" />
          <h1 className="text-xl font-semibold tracking-tight">AI Storyteller Studio</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex gap-2 mb-8 p-1 bg-zinc-900 rounded-xl w-fit border border-zinc-800">
          <button
            onClick={() => setActiveTab('script')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'script' 
                ? 'bg-zinc-800 text-white shadow-sm' 
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
            }`}
          >
            <FileText className="w-4 h-4" />
            Pembuat Skrip
          </button>
          <button
            onClick={() => setActiveTab('prompt')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'prompt' 
                ? 'bg-zinc-800 text-white shadow-sm' 
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Pembuat Prompt
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3 text-red-400">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {activeTab === 'script' ? (
          <div className="grid md:grid-cols-[350px_1fr] gap-6">
            <div className="space-y-5 bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 h-fit">
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1.5">Judul Narasi</label>
                <input 
                  type="text" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Cth: Misteri Kosan No. 4"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1.5">Nama Narasumber</label>
                <input 
                  type="text" 
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="Cth: Dimas"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1.5">Lokasi Kejadian</label>
                <input 
                  type="text" 
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Cth: Bandung, Jawa Barat"
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1.5">Link Contoh (Opsional)</label>
                <input 
                  type="url" 
                  value={exampleLink}
                  onChange={(e) => setExampleLink(e.target.value)}
                  placeholder="https://youtu.be/..."
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>
              
              <button
                onClick={handleGenerateScript}
                disabled={isGeneratingScript}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 rounded-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-4"
              >
                {isGeneratingScript ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {isGeneratingScript ? 'Menulis Skrip...' : 'Buat Skrip AI'}
              </button>
            </div>

            <div className="bg-zinc-900/50 rounded-2xl border border-zinc-800 flex flex-col overflow-hidden min-h-[500px]">
              <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-900 flex justify-between items-center">
                <span className="text-sm font-medium text-zinc-300">Hasil Skrip</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-zinc-500">Bisa diedit manual</span>
                  {script && (
                    <button
                      onClick={downloadScriptWord}
                      className="text-zinc-400 hover:text-emerald-500 transition-colors flex items-center gap-1 text-xs font-medium"
                      title="Download Word"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                  )}
                </div>
              </div>
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="Skrip akan muncul di sini. Anda dapat mengeditnya sebelum membuat prompt."
                className="flex-1 w-full bg-transparent p-6 text-zinc-300 text-base leading-relaxed resize-none focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex justify-between items-end">
              <div>
                <h2 className="text-xl font-semibold mb-1">Prompt Video AI</h2>
                <p className="text-sm text-zinc-400">Skrip telah dipecah sesuai aturan karakter dan kata.</p>
              </div>
              <div className="flex gap-2">
                {prompts.length > 0 && (
                  <button
                    onClick={downloadPromptsWord}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium py-2 px-4 rounded-lg flex items-center gap-2 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    Download Word
                  </button>
                )}
                <button
                  onClick={handleGeneratePrompts}
                  className="bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium py-2 px-4 rounded-lg flex items-center gap-2 transition-all"
                >
                  <Play className="w-4 h-4" />
                  Regenerate Prompts
                </button>
              </div>
            </div>

            {prompts.length === 0 ? (
              <div className="text-center py-20 bg-zinc-900/50 rounded-2xl border border-zinc-800 border-dashed">
                <MessageSquare className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                <p className="text-zinc-400">Belum ada prompt yang dibuat.</p>
                <button 
                  onClick={() => setActiveTab('script')}
                  className="mt-4 text-emerald-500 hover:text-emerald-400 text-sm font-medium"
                >
                  Kembali ke Pembuat Skrip
                </button>
              </div>
            ) : (
              <div className="grid gap-4">
                {prompts.map((prompt, index) => (
                  <div key={index} className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-5 group hover:border-zinc-700 transition-colors">
                    <div className="flex justify-between items-start gap-4 mb-3">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-zinc-800 text-xs font-medium text-zinc-400 shrink-0">
                        {index + 1}
                      </span>
                      <button
                        onClick={() => copyToClipboard(prompt, index)}
                        className="text-zinc-500 hover:text-white transition-colors p-1"
                        title="Copy prompt"
                      >
                        {copiedIndex === index ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-sm text-zinc-300 leading-relaxed font-mono">
                      {prompt}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
