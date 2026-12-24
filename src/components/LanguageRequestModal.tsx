import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Globe, Send, ExternalLink, CheckCircle2, Sparkles } from 'lucide-react';
import { doc, setDoc, addDoc, collection, increment, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAppContext } from '../context/AppContext';
import { pickLang } from '../i18n/translations';

interface LanguageRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const POPULAR_REQUESTS = [
  { slug: 'portuguese', label: 'Português' },
  { slug: 'italian', label: 'Italiano' },
  { slug: 'arabic', label: 'العربية' },
  { slug: 'russian', label: 'Русский' },
  { slug: 'japanese', label: '日本語' },
  { slug: 'korean', label: '한국어' },
  { slug: 'chinese', label: '中文' },
  { slug: 'hindi', label: 'हिन्दी' },
];

const WEBSITE_URL = 'https://www.hisongamez.com/game.html?id=lucky-or-not';

const LanguageRequestModal: React.FC<LanguageRequestModalProps> = ({ isOpen, onClose }) => {
  const { language, user, playClick, showToast } = useAppContext();
  const L = <T,>(en: T, tr: T, de: T, fr: T, es: T) => pickLang(language, { en, tr, de, fr, es });

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [customLang, setCustomLang] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleClose = () => {
    playClick();
    setSubmitted(false);
    setSelectedSlug(null);
    setCustomLang('');
    onClose();
  };

  const handleSubmit = async () => {
    const picked = POPULAR_REQUESTS.find(p => p.slug === selectedSlug);
    const finalLabel = customLang.trim() || picked?.label || '';
    if (!finalLabel) {
      showToast(
        L(
          'Please select or type a language.',
          'Lütfen bir dil seçin veya yazın.',
          'Bitte wähle eine Sprache oder gib sie ein.',
          'Veuillez choisir ou saisir une langue.',
          'Por favor selecciona o escribe un idioma.'
        ),
        'error'
      );
      return;
    }

    const slug = (picked?.slug || finalLabel.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/gi, '_').replace(/^_|_$/g, '') || 'other').slice(0, 40);

    playClick();
    setIsSubmitting(true);
    try {
      await Promise.all([
        setDoc(
          doc(db, 'language_requests', slug),
          {
            label: finalLabel,
            count: increment(1),
            lastRequestedAt: serverTimestamp(),
            lastRequestedBy: user?.name || 'Guest',
          },
          { merge: true }
        ),
        addDoc(collection(db, 'language_request_logs'), {
          language: finalLabel,
          slug,
          requestedBy: user?.name || 'Guest',
          appLanguage: language,
          createdAt: serverTimestamp(),
        }),
      ]);
    } catch (err) {
      console.warn('Language request Firestore sync warning:', err);
    } finally {
      setIsSubmitting(false);
      setSubmitted(true);
      showToast(
        L(
          'Thank you! Your language request was sent.',
          'Teşekkürler! Dil isteğiniz iletildi.',
          'Danke! Dein Sprachwunsch wurde gesendet.',
          'Merci ! Votre demande de langue a été envoyée.',
          '¡Gracias! Tu solicitud de idioma fue enviada.'
        ),
        'success'
      );
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-[210] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-5"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 16 }}
            onClick={e => e.stopPropagation()}
            className="bg-white rounded-[2rem] w-full max-w-sm shadow-2xl border border-slate-100 overflow-hidden"
          >
            {/* Header */}
            <div className="relative bg-gradient-to-br from-violet-600 to-indigo-600 px-6 pt-6 pb-5 text-white">
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close"
                className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
              <div className="flex items-center gap-3 pr-8">
                <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                  <Globe size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-black leading-tight">
                    {L(
                      'Request a Language',
                      'Hangi Dili İstersiniz?',
                      'Sprache wünschen',
                      'Demander une langue',
                      '¿Qué idioma deseas?'
                    )}
                  </h3>
                  <p className="text-xs text-violet-100 font-medium mt-0.5">
                    {L(
                      'Vote for the next language we should add!',
                      'Sıradaki eklenecek dil için oy verin!',
                      'Stimme für die nächste Sprache ab!',
                      'Votez pour la prochaine langue à ajouter !',
                      '¡Vota por el próximo idioma que agregaremos!'
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              {submitted ? (
                <div className="py-5 text-center space-y-3">
                  <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center">
                    <CheckCircle2 size={32} />
                  </div>
                  <h4 className="text-lg font-black text-slate-800">
                    {L('Request Received!', 'İsteğiniz Alındı!', 'Wunsch erhalten!', 'Demande reçue !', '¡Solicitud recibida!')}
                  </h4>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed px-2">
                    {L(
                      'We track the most requested languages and prioritize them in upcoming updates.',
                      'En çok istenen dilleri takip edip sıradaki güncellemelerde önceliklendiriyoruz.',
                      'Wir zählen die meistgewünschten Sprachen und priorisieren sie in kommenden Updates.',
                      'Nous suivons les langues les plus demandées pour nos prochaines mises à jour.',
                      'Registramos los idiomas más pedidos y los priorizamos en próximas actualizaciones.'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-sm transition-all active:scale-95"
                  >
                    {L('Done', 'Tamam', 'Fertig', 'Terminé', 'Listo')}
                  </button>
                </div>
              ) : (
                <>
                  {/* Quick-pick chips */}
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_REQUESTS.map(item => {
                      const active = selectedSlug === item.slug && !customLang.trim();
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => {
                            playClick();
                            setSelectedSlug(item.slug);
                            setCustomLang('');
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 transition-all active:scale-95 ${
                            active
                              ? 'border-violet-500 bg-violet-50 text-violet-700'
                              : 'border-slate-100 bg-slate-50 text-slate-600 hover:border-slate-200'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom language input */}
                  <div>
                    <input
                      type="text"
                      value={customLang}
                      onChange={e => {
                        setCustomLang(e.target.value);
                        if (e.target.value.trim()) setSelectedSlug(null);
                      }}
                      maxLength={32}
                      placeholder={L(
                        'Or type another language...',
                        'Veya başka bir dil yazın...',
                        'Oder andere Sprache eingeben...',
                        'Ou tapez une autre langue...',
                        'O escribe otro idioma...'
                      )}
                      className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-100 focus:border-violet-400 focus:bg-white focus:outline-none text-sm font-bold text-slate-700 placeholder:text-slate-400 transition-colors"
                    />
                  </div>

                  {/* Submit button */}
                  <button
                    type="button"
                    disabled={isSubmitting || (!selectedSlug && !customLang.trim())}
                    onClick={handleSubmit}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:opacity-45 text-white font-black text-sm shadow-lg shadow-violet-200 flex items-center justify-center gap-2 transition-all active:scale-95"
                  >
                    <Send size={16} />
                    {isSubmitting
                      ? L('Sending...', 'Gönderiliyor...', 'Wird gesendet...', 'Envoi...', 'Enviando...')
                      : L('Submit Request', 'İsteği Gönder', 'Wunsch absenden', 'Envoyer la demande', 'Enviar solicitud')}
                  </button>
                </>
              )}

              {/* Divider + Website Comment Link */}
              <div className="pt-3 border-t border-slate-100">
                <a
                  href={WEBSITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playClick()}
                  className="w-full py-2.5 px-4 rounded-2xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 text-amber-800 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles size={14} className="text-amber-500 shrink-0" />
                  <span>
                    {L(
                      'Or leave a comment on our website',
                      'Veya web sitemizde yorum yazın',
                      'Oder kommentiere auf unserer Website',
                      'Ou laissez un commentaire sur notre site',
                      'O deja un comentario en nuestra web'
                    )}
                  </span>
                  <ExternalLink size={13} className="shrink-0 opacity-70" />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LanguageRequestModal;
