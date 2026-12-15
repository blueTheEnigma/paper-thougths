"use client";
import { motion } from 'framer-motion';
import { CheckCircle2, X, ShieldCheck, GraduationCap, Lock, Check, Bell } from 'lucide-react';
import PanguinAvatar from '@/components/PanguinAvatar';
import PushNotificationBell from '@/components/notifications/PushNotificationBell';

const PRESET_AVATARS = [
  { name: 'Seedling', image: '/images/panguin/seedling.png', minLeaves: 0 },
  { name: 'Page Turner', image: '/images/panguin/page_turner.png', minLeaves: 50 },
  { name: 'Inkwell', image: '/images/panguin/inkwell.png', minLeaves: 150 },
  { name: 'Chronicler', image: '/images/panguin/chronicler.png', minLeaves: 500 },
  { name: 'Archivist', image: '/images/panguin/archivist.png', minLeaves: 1500 },
  { name: 'Lore Keeper', image: '/images/panguin/lore_keeper.png', minLeaves: 4000 },
];

export default function SettingsTab({
  genres = [],
  chaptersList = [],
  fullName,
  onChangeFullName,
  alias,
  onChangeAlias,
  chapter,
  onChangeChapter,
  whatsapp,
  onChangeWhatsapp,
  instagram,
  onChangeInstagram,
  birthday,
  onChangeBirthday,
  selectedGenres = [],
  onToggleGenre,
  savingProfile,
  profileSuccess,
  profileError,
  onSaveProfile,
  sabbaticalUntil,
  onOpenSabbaticalModal,
  lifetimeLeaves,
  avatarUrl,
  archetype,
  uploadingAvatar,
  onAvatarUpload,
  onPresetSelect,
  onRemoveAvatar,
}) {
  const isSabbaticalActive = sabbaticalUntil && new Date(sabbaticalUntil) > new Date();

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-start max-w-6xl mx-auto"
    >
      <div className="lg:col-span-2 space-y-6 sm:space-y-8">
        <div className="bg-white border border-sage/15 p-6 sm:p-8 rounded-[32px] shadow-sm space-y-6">
          <div className="border-b border-sage/10 pb-4">
            <h3 className="text-xl font-display font-extrabold text-burgundy">Profile Details</h3>
            <p className="text-xs text-ink/60 font-serif mt-1">Update your public profile and preferences.</p>
          </div>

          <form onSubmit={onSaveProfile} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => onChangeFullName(e.target.value)}
                  required
                  placeholder="John Doe"
                  className="w-full bg-cream/20 border border-sage/25 rounded-xl py-2.5 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-ink"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Reader Alias</label>
                  <span className="text-[9px] text-ink/40 font-mono">Public @handle</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40 font-bold text-xs">@</span>
                  <input
                    type="text"
                    value={alias}
                    onChange={(e) => onChangeAlias(e.target.value)}
                    placeholder="your_alias"
                    className="w-full bg-cream/20 border border-sage/25 rounded-xl py-2.5 pl-7 pr-3 focus:outline-none focus:border-burgundy text-xs font-bold text-ink"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Chapter</label>
                <select
                  value={chapter}
                  onChange={(e) => onChangeChapter(e.target.value)}
                  className="w-full bg-white border border-sage/25 rounded-xl py-2.5 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-burgundy"
                >
                  <option value="Other">Other / None</option>
                  {chaptersList.map((chap) => (
                    <option key={chap} value={chap}>{chap}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">WhatsApp Number</label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => onChangeWhatsapp(e.target.value)}
                  placeholder="+234..."
                  className="w-full bg-cream/20 border border-sage/25 rounded-xl py-2.5 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-ink"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Instagram Handle</label>
                <input
                  type="text"
                  value={instagram}
                  onChange={(e) => onChangeInstagram(e.target.value)}
                  placeholder="@username"
                  className="w-full bg-cream/20 border border-sage/25 rounded-xl py-2.5 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-ink"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50">Birthday</label>
              <input
                type="date"
                value={birthday}
                onChange={(e) => onChangeBirthday(e.target.value)}
                className="w-full bg-cream/20 border border-sage/25 rounded-xl py-2.5 px-3 focus:outline-none focus:border-burgundy text-xs font-bold text-ink"
              />
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-bold uppercase tracking-wider text-ink/50 block">Preferred Genres</label>
              <div className="flex flex-wrap gap-2">
                {genres.map((genreItem) => {
                  const isSelected = selectedGenres.includes(genreItem);
                  return (
                    <button
                      type="button"
                      key={genreItem}
                      onClick={() => onToggleGenre(genreItem)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                        isSelected
                          ? 'bg-burgundy text-cream border-burgundy shadow-sm'
                          : 'bg-white text-ink/60 border-sage/20 hover:border-sage/45'
                      }`}
                    >
                      {genreItem}
                    </button>
                  );
                })}
              </div>
            </div>

            {profileSuccess && (
              <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <CheckCircle2 size={16} />
                <span>{profileSuccess}</span>
              </div>
            )}

            {profileError && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <X size={16} className="bg-red-700 text-white rounded-full p-0.5" />
                <span>{profileError}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingProfile}
                className="bg-burgundy hover:bg-ink text-cream font-bold text-xs py-3 px-8 rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer"
              >
                {savingProfile ? 'Saving Details...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>

        {/* Academic / Exam Sabbatical Shield Card */}
        <div className="bg-white border border-sage/15 p-6 sm:p-8 rounded-[32px] shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-sage/10 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">🎓</span>
                <h3 className="text-xl font-display font-extrabold text-burgundy">Academic &amp; Exam Sabbatical Shield</h3>
              </div>
              <p className="text-xs text-ink/60 font-serif mt-1">
                Protect your membership standing during university examinations, thesis defense, or intense study periods.
              </p>
            </div>
            {isSabbaticalActive ? (
              <span className="self-start sm:self-auto bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full flex items-center gap-1.5">
                <CheckCircle2 size={12} className="text-emerald-700" />
                <span>Active until {new Date(sabbaticalUntil).toLocaleDateString()}</span>
              </span>
            ) : (
              <span className="self-start sm:self-auto bg-sage/10 border border-sage/20 text-ink/50 text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full">
                Available (1x / Year)
              </span>
            )}
          </div>

          {isSabbaticalActive ? (
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/60 space-y-2">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs font-sans">
                <ShieldCheck size={16} className="text-emerald-700" />
                <span>Your Sabbatical Shield is Currently Active</span>
              </div>
              <p className="text-xs font-serif text-emerald-950/80 leading-relaxed">
                Your weekly and monthly review quotas are safely frozen until <strong>{new Date(sabbaticalUntil).toLocaleDateString()}</strong>. You will not receive inactivity strikes, and your consecutive Book of the Month counters are paused. Focus on your exams!
              </p>
              <div className="pt-1 text-[11px] font-mono text-emerald-800">
                {Math.max(0, Math.ceil((new Date(sabbaticalUntil) - new Date()) / (1000 * 60 * 60 * 24)))} days remaining
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs font-serif text-ink/75 leading-relaxed">
                As writers and readers, university exams and academic rigor require full concentration. To prevent student members from receiving inactivity strikes or eviction, you may claim a <strong>30-Day</strong> or <strong>60-Day</strong> Sabbatical Shield once per calendar year.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-cream/30 border border-sage/15 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-burgundy">30-Day Shield</span>
                  <p className="text-[11px] font-serif text-ink/70">Ideal for midterms, semester exam papers, and short project sprints.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-cream/30 border border-sage/15 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-burgundy">60-Day Shield</span>
                  <p className="text-[11px] font-serif text-ink/70">Comprehensive protection for final year thesis defense, bar exams, or intensive clearance.</p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onOpenSabbaticalModal}
                  className="bg-burgundy hover:bg-ink text-cream font-bold text-xs py-3 px-6 rounded-xl transition-all shadow-md hover:shadow-lg flex items-center gap-2 cursor-pointer"
                >
                  <GraduationCap size={15} />
                  <span>Request Academic Sabbatical</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Avatar & Push */}
      <div className="space-y-6 sm:space-y-8">
        <div className="bg-white border border-sage/15 p-6 sm:p-8 rounded-[32px] shadow-sm space-y-6 text-center">
          <h3 className="text-sm font-bold uppercase tracking-wider text-burgundy">Your Avatar</h3>

          <div className="flex flex-col items-center justify-center space-y-4">
            <PanguinAvatar
              lifetimeLeaves={lifetimeLeaves}
              avatarUrl={avatarUrl}
              variant="full"
              className="justify-center text-center"
              archetype={archetype}
            />

            <div className="w-full pt-4 border-t border-sage/10 space-y-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-ink/50 text-left">Upload Custom Picture</label>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={onAvatarUpload}
                  disabled={uploadingAvatar}
                  className="hidden"
                  id="avatar-file-upload"
                />
                <label
                  htmlFor="avatar-file-upload"
                  className="flex-1 bg-sage/5 hover:bg-sage/15 text-ink/70 border border-dashed border-sage/30 hover:border-sage/50 rounded-xl py-2.5 px-3 text-center text-xs font-bold uppercase tracking-wider cursor-pointer transition-all"
                >
                  {uploadingAvatar ? 'Uploading...' : 'Choose Image'}
                </label>

                {avatarUrl && (
                  <button
                    type="button"
                    onClick={onRemoveAvatar}
                    disabled={uploadingAvatar}
                    className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200/50 rounded-xl py-2.5 px-4 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                    title="Restore default evolving panguin avatar"
                  >
                    Reset
                  </button>
                )}
              </div>
              <p className="text-[10px] text-ink/40 text-left font-serif leading-normal italic">
                Custom PNG/JPEG/WebP/GIF upload overrides preset avatar. Limit 1.5MB.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-sage/15 p-6 sm:p-8 rounded-[32px] shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-burgundy">Preset Avatars</h3>
            <p className="text-[10px] text-ink/50 font-serif mt-0.5">Mascots represent your journey. Earn leaves to unlock them.</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {PRESET_AVATARS.map((stage) => {
              const isUnlocked = lifetimeLeaves >= stage.minLeaves;
              const isSelected = avatarUrl === stage.image;
              return (
                <button
                  key={stage.name}
                  type="button"
                  onClick={() => onPresetSelect(stage.image)}
                  disabled={uploadingAvatar || !isUnlocked}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all relative ${
                    !isUnlocked
                      ? 'bg-ink/5 border-sage/10 opacity-50 cursor-not-allowed'
                      : isSelected
                        ? 'bg-burgundy/5 border-burgundy shadow-sm scale-105 cursor-pointer'
                        : 'bg-white border-sage/15 hover:border-sage/40 hover:scale-102 cursor-pointer'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full overflow-hidden border border-sage/10 bg-cream flex items-center justify-center relative ${!isUnlocked ? 'filter grayscale' : ''}`}>
                    <img src={stage.image} alt={stage.name} className="w-full h-full object-cover" />
                    {!isUnlocked && (
                      <div className="absolute inset-0 bg-ink/30 flex items-center justify-center text-white">
                        <Lock size={12} className="stroke-[2.5px]" />
                      </div>
                    )}
                  </div>
                  <span className="text-[8px] font-sans font-bold text-ink/70 text-center uppercase tracking-wide truncate max-w-full">
                    {stage.name}
                  </span>
                  {isUnlocked && isSelected && (
                    <div className="absolute top-1 right-1 w-2.5 h-2.5 bg-burgundy rounded-full flex items-center justify-center border border-white">
                      <Check size={6} className="text-white" />
                    </div>
                  )}
                  {!isUnlocked && (
                    <span className="text-[7px] font-mono text-burgundy font-bold uppercase tracking-tighter leading-none">
                      {stage.minLeaves} 🍃
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-sage/15 p-6 sm:p-8 rounded-[32px] shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-sage/10 pb-3">
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-burgundy flex items-center gap-2">
                <Bell size={16} className="text-[#c96a42]" />
                <span>Sanctuary Push Notifications</span>
              </h4>
              <p className="text-xs text-ink/60 font-serif mt-0.5">
                Receive lock-screen alerts for Page Pirate notes, prompt drops, and standing notices.
              </p>
            </div>
          </div>
          <div className="pt-1 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-cream/30 border border-sage/15 p-4 rounded-2xl">
            <div className="space-y-1">
              <span className="text-xs font-bold text-ink/90 font-serif">Lock-Screen &amp; Device Push</span>
              <p className="text-[11px] text-ink/60 font-serif">
                No app store required. Works natively on mobile and desktop browsers via Web Push.
              </p>
            </div>
            <PushNotificationBell />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
