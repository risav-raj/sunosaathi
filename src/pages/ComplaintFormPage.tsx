import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Camera,
  X,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Construction,
  Lightbulb,
  Droplets,
  Trash2,
  AlertCircle,
  CheckCircle,
  FolderOpen,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import {
  getCategories,
  createComplaint,
  saveComplaintDraft,
  loadComplaintDraft,
  clearComplaintDraft,
} from '../services/complaintService';
import { prepareComplaintPhoto, validateImageFile } from '../services/storageService';
import { getAccurateDeviceLocation } from '../services/locationService';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input, Textarea } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { LiveCameraModal } from '../components/ui/LiveCameraModal';
import { toast } from '../components/ui/Toast';
import type { CategoryInfo, ComplaintCategory, ComplaintFormData } from '../types';

const CATEGORY_ORDER: ComplaintCategory[] = [
  'road_damage',
  'streetlight',
  'water_supply',
  'garbage',
];

export function CategoryIcon({
  icon,
  className = 'h-5 w-5',
}: {
  icon: CategoryInfo['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'road':
      return <Construction className={className} />;
    case 'lamp':
      return <Lightbulb className={className} />;
    case 'droplet':
      return <Droplets className={className} />;
    case 'trash':
      return <Trash2 className={className} />;
  }
}

export function ComplaintFormPage() {
  const { t, currentLanguage } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState<ComplaintFormData>(() => {
    const draft = loadComplaintDraft();
    return {
      category: draft?.category || '',
      description: draft?.description || '',
      locationText: draft?.locationText || '',
      latitude: draft?.latitude ?? null,
      longitude: draft?.longitude ?? null,
      preferredLanguage: draft?.preferredLanguage || currentLanguage,
    };
  });
  const [hasDraftBanner, setHasDraftBanner] = useState(() => !!loadComplaintDraft());
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [storageWarning, setStorageWarning] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showSummaryModal, setShowSummaryModal] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const categories = getCategories();

  useEffect(() => {
    setFormData((prev) => ({ ...prev, preferredLanguage: currentLanguage }));
  }, [currentLanguage]);

  useEffect(() => {
    if (formData.category || formData.description || formData.locationText) {
      saveComplaintDraft({
        category: formData.category,
        description: formData.description,
        locationText: formData.locationText,
        latitude: formData.latitude,
        longitude: formData.longitude,
        preferredLanguage: formData.preferredLanguage,
      });
    }
  }, [formData]);

  const currentCategory = categories.find((c) => c.id === formData.category);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setError(validation.error || 'Invalid image file');
      return;
    }

    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }

    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setStorageWarning('');
    setError('');
  };

  const removePhoto = () => {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(null);
    setPhotoPreview(null);
    setStorageWarning('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getCurrentLocation = async () => {
    setLocating(true);
    setError('');
    try {
      const gps = await getAccurateDeviceLocation(currentLanguage, 5000);
      if (!gps) {
        setError(t('locationError'));
        return;
      }

      setFormData((prev) => ({
        ...prev,
        latitude: gps.latitude,
        longitude: gps.longitude,
        locationText: gps.locationText,
      }));

      toast(`Location detected (±${Math.round(gps.accuracy)}m)`, { variant: 'success' });
    } catch {
      setError(t('locationError'));
    } finally {
      setLocating(false);
    }
  };

  const validateStep = (): boolean => {
    switch (step) {
      case 0:
        if (!formData.category) {
          setError(t('selectCategory'));
          return false;
        }
        break;
      case 1:
        if (!formData.description.trim()) {
          setError(t('enterDescription'));
          return false;
        }
        break;
      case 2:
        if (!formData.locationText.trim()) {
          setError(t('enterLocation'));
          return false;
        }
        break;
    }
    setError('');
    return true;
  };

  const nextStep = () => {
    if (validateStep()) {
      setStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    setError('');
    setStep((prev) => Math.max(0, prev - 1));
  };

  const openConfirmation = () => {
    if (!formData.category || !formData.description.trim() || !formData.locationText.trim()) {
      setError('Please complete category, description, and location.');
      return;
    }
    setShowSummaryModal(true);
  };

  const handleSubmit = async (skipPhotoOnUploadError = false) => {
    if (!user) {
      toast(t('loginRequired'), { variant: 'warning' });
      navigate('/login');
      return;
    }
    if (!formData.category) return;

    setSubmitting(true);
    setError('');

    try {
      let photoUrl: string | null = null;

      if (photoFile && !skipPhotoOnUploadError) {
        setUploading(true);
        try {
          const result = await prepareComplaintPhoto(photoFile, (p) =>
            setUploadProgress(p.progress)
          );
          photoUrl = result.url;
        } catch (uploadErr) {
          const msg =
            uploadErr instanceof Error ? uploadErr.message : 'Photo preparation failed.';
          setStorageWarning(msg);
          setUploading(false);
          setSubmitting(false);
          setShowSummaryModal(false);
          toast(msg, { variant: 'warning' });
          return;
        }
        setUploading(false);
      }

      const savedId = await createComplaint({
        userId: user.uid,
        category: formData.category,
        description: formData.description,
        locationText: formData.locationText,
        latitude: formData.latitude ?? null,
        longitude: formData.longitude ?? null,
        photoUrl,
        preferredLanguage: formData.preferredLanguage,
      });

      clearComplaintDraft();
      setShowSummaryModal(false);
      toast(`${t('complaintSubmitted')}: ${savedId}`, { variant: 'success' });
      navigate(`/track/${savedId}`);
    } catch (err) {
      console.error('Complaint submission error:', err);
      const message = err instanceof Error ? err.message : t('submissionFailed');
      setError(message);
      toast(message, { variant: 'error' });
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  };

  const steps = [
    { title: t('stepCategory') },
    { title: t('stepDescription') },
    { title: t('stepLocation') },
    { title: t('stepPhoto') },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="p-2 rounded-lg text-gray-500 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          aria-label={t('back')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
            {t('newFormComplaint')}
          </h1>
          <p className="text-sm text-gray-600 dark:text-slate-400">{t('newComplaintSubtitle')}</p>
        </div>
      </div>

      {hasDraftBanner && (
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 flex items-center justify-between gap-3 text-sm text-blue-900 dark:text-blue-200">
          <span>Unsaved complaint draft restored from your browser.</span>
          <button
            type="button"
            onClick={() => {
              clearComplaintDraft();
              setFormData({
                category: '',
                description: '',
                locationText: '',
                latitude: null,
                longitude: null,
                preferredLanguage: currentLanguage,
              });
              setHasDraftBanner(false);
              setStep(0);
            }}
            className="text-xs font-semibold text-blue-700 dark:text-blue-300 hover:underline shrink-0"
          >
            Discard Draft
          </button>
        </div>
      )}

      <div className="flex items-center gap-2">
        {steps.map((s, i) => (
          <div key={s.title} className="flex-1">
            <div
              className={clsx(
                'h-2 rounded-full transition-colors',
                i <= step ? 'bg-primary-600' : 'bg-gray-200 dark:bg-slate-800'
              )}
            />
            <span className="hidden sm:block text-[11px] text-gray-500 dark:text-slate-400 mt-1 truncate">
              {s.title}
            </span>
          </div>
        ))}
      </div>

      <Card padding="lg">
        {error && (
          <div className="mb-5 p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 flex items-start gap-2 text-red-700 dark:text-red-300 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {storageWarning && (
          <div className="mb-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 space-y-3 text-sm text-amber-900 dark:text-amber-200">
            <p className="font-medium">{storageWarning}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  removePhoto();
                  void handleSubmit(true);
                }}
                loading={submitting}
              >
                Submit Complaint Without Photo
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setStorageWarning('')}>
                Dismiss
              </Button>
            </div>
          </div>
        )}

        {step === 0 && (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
                {t('selectCategory')}
              </h2>
              <p className="text-gray-500 dark:text-slate-400 text-sm">
                {t('selectCategoryDesc')}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CATEGORY_ORDER.map((catId) => {
                const cat = categories.find((c) => c.id === catId);
                if (!cat) return null;
                const isSelected = formData.category === catId;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, category: catId }));
                      setError('');
                    }}
                    className={clsx(
                      'relative p-4 rounded-xl border-2 transition-all text-left',
                      isSelected
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/50'
                        : 'border-gray-200 dark:border-slate-800 hover:border-gray-300 dark:hover:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className="p-2.5 rounded-xl bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 shrink-0">
                        <CategoryIcon icon={cat.icon} className="h-5 w-5" />
                      </div>
                      <div className="pr-5">
                        <p className="font-semibold text-gray-900 dark:text-slate-100 text-sm">
                          {cat.name[currentLanguage]}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-slate-400 mt-0.5">
                          {cat.description[currentLanguage]}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <CheckCircle className="absolute top-3 right-3 h-5 w-5 text-primary-600" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
                {t('describeProblem')}
              </h2>
              <p className="text-gray-500 dark:text-slate-400 text-sm">
                {t('describeProblemDesc')}
              </p>
            </div>
            <Textarea
              label={t('description')}
              placeholder={t('descriptionPlaceholder')}
              value={formData.description}
              maxLength={2000}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              rows={5}
            />
            <div className="text-xs text-gray-500 dark:text-slate-400 text-right">
              {formData.description.length} / 2000
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
                {t('enterLocation')}
              </h2>
              <p className="text-gray-500 dark:text-slate-400 text-sm">
                {t('enterLocationDesc')}
              </p>
            </div>
            <Input
              label={t('location')}
              placeholder={t('locationPlaceholder')}
              value={formData.locationText}
              maxLength={500}
              onChange={(e) => setFormData((prev) => ({ ...prev, locationText: e.target.value }))}
              icon={<MapPin className="h-5 w-5" />}
            />
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={getCurrentLocation}
              loading={locating}
              icon={<MapPin className="h-4 w-4" />}
            >
              {locating ? t('gettingLocation') : 'Upload GPS Location'}
            </Button>
            {formData.latitude != null && formData.longitude != null && (
              <p className="text-xs text-teal-700 dark:text-teal-400 text-center">
                Coordinates attached: {formData.latitude.toFixed(5)},{' '}
                {formData.longitude.toFixed(5)}
              </p>
            )}
            <p className="text-xs text-gray-500 dark:text-slate-400 text-center">
              {t('locationOptional')}
            </p>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="text-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
                {t('addPhoto')}
              </h2>
              <p className="text-gray-500 dark:text-slate-400 text-sm">{t('addPhotoDesc')}</p>
            </div>

            {photoPreview ? (
              <div className="relative aspect-video rounded-xl overflow-hidden bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700">
                <img src={photoPreview} alt={t('preview')} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={removePhoto}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors"
                  aria-label={t('removePhoto')}
                >
                  <X className="h-4 w-4" />
                </button>
                {uploading && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-4 py-2 text-white text-sm">
                    <div className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {t('uploading')} {Math.round(uploadProgress)}%
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCameraModal(true)}
                    className="border-2 border-dashed border-primary-300 dark:border-primary-700 rounded-xl p-6 text-center hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <Camera className="h-9 w-9 text-primary-600 dark:text-primary-400 mx-auto mb-2" />
                    <p className="text-gray-800 dark:text-slate-100 font-semibold text-sm">
                      Click Live Photo
                    </p>
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                      Use camera on the spot
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl p-6 text-center hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <FolderOpen className="h-9 w-9 text-gray-500 dark:text-slate-400 mx-auto mb-2" />
                    <p className="text-gray-800 dark:text-slate-100 font-semibold text-sm">
                      Upload from Folder
                    </p>
                    <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                      {t('imageFormats')}
                    </p>
                  </button>
                </div>
                <LiveCameraModal
                  open={showCameraModal}
                  onOpenChange={setShowCameraModal}
                  onCapture={(file) => {
                    const validation = validateImageFile(file);
                    if (!validation.valid) {
                      setError(validation.error || 'Invalid image');
                      return;
                    }
                    setError('');
                    setPhotoFile(file);
                    setPhotoPreview(URL.createObjectURL(file));
                  }}
                />
              </div>
            )}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between pt-5 border-t border-gray-100 dark:border-slate-800">
          <Button type="button" variant="ghost" onClick={prevStep} disabled={step === 0}>
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            {t('back')}
          </Button>
          {step < steps.length - 1 ? (
            <Button type="button" onClick={nextStep}>
              {t('next')}
              <ArrowRight className="h-4 w-4 ml-1.5" />
            </Button>
          ) : (
            <Button type="button" onClick={openConfirmation} loading={submitting || uploading}>
              {t('confirmComplaint')}
            </Button>
          )}
        </div>
      </Card>

      <Modal
        open={showSummaryModal}
        onOpenChange={setShowSummaryModal}
        title={t('complaintSummary')}
        size="lg"
      >
        <div className="space-y-4 text-sm">
          {currentCategory && (
            <div className="flex items-center gap-3 p-3 bg-primary-50 dark:bg-slate-800 rounded-xl">
              <div className="p-2 rounded-lg bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300">
                <CategoryIcon icon={currentCategory.icon} className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold text-gray-900 dark:text-slate-100">
                  {currentCategory.name[currentLanguage]}
                </p>
                <p className="text-xs text-gray-600 dark:text-slate-400">
                  {currentCategory.description[currentLanguage]}
                </p>
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase">
              {t('description')}
            </p>
            <p className="text-gray-800 dark:text-slate-200 mt-1 whitespace-pre-wrap">
              {formData.description}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase">
              {t('location')}
            </p>
            <p className="text-gray-800 dark:text-slate-200 mt-1 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-gray-400 shrink-0" />
              <span>{formData.locationText}</span>
            </p>
          </div>

          {photoPreview && (
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-slate-400 uppercase mb-1">
                {t('photo')}
              </p>
              <div className="aspect-video rounded-xl overflow-hidden bg-gray-100 dark:bg-slate-800">
                <img src={photoPreview} alt={t('preview')} className="w-full h-full object-cover" />
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-gray-100 dark:border-slate-800 flex flex-wrap gap-3 justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setShowSummaryModal(false)}
              disabled={submitting}
            >
              {t('cancel')}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setShowSummaryModal(false);
                setStep(1);
              }}
              disabled={submitting}
            >
              {t('edit')}
            </Button>
            <Button
              type="button"
              onClick={() => void handleSubmit(false)}
              loading={submitting || uploading}
            >
              {submitting ? t('submitting') : t('confirmSubmit')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
