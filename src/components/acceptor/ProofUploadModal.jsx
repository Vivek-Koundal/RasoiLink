import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Camera, Upload, Users, CheckCircle2, X, Sparkles, Image as ImageIcon } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function ProofUploadModal({ donation, onClose }) {
  const { verifyDonation, showAuthAlert } = useApp();
  const cameraVideoRef = useRef(null);
  const isMountedRef = useRef(false);
  const photoInputRef = useRef(null);

  const [beneficiaryCount, setBeneficiaryCount] = useState(
    donation.quantity_servings ? String(donation.quantity_servings) : '60'
  );
  const [notes, setNotes] = useState('Hot nutritious food safely served to families at community camp.');
  const [photoUrl, setPhotoUrl] = useState(
    'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [cameraError, setCameraError] = useState('');
  const [isOpeningCamera, setIsOpeningCamera] = useState(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (cameraVideoRef.current && cameraStream) {
      cameraVideoRef.current.srcObject = cameraStream;
    }

    return () => {
      cameraStream?.getTracks().forEach(track => track.stop());
    };
  }, [cameraStream]);

  const samplePhotos = [
    {
      title: 'Community Camp',
      url: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80'
    },
    {
      title: 'Night Shelter Meal',
      url: 'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=800&q=80'
    },
    {
      title: 'Children Langar',
      url: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80'
    }
  ];

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      setCameraError('');
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const openCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Live camera access is unavailable in this browser or connection. Use HTTPS or localhost, or choose a photo instead.');
      return;
    }

    setIsOpeningCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } }
      });
      if (!isMountedRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      setCameraStream(stream);
    } catch (error) {
      if (!isMountedRef.current) return;
      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        setCameraError('Camera permission was denied. Allow camera access in your browser settings, then try again, or choose a photo instead.');
      } else if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
        setCameraError('No camera was found on this device. Choose a photo instead.');
      } else if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') {
        setCameraError('The camera may be in use by another app. Close it and try again, or choose a photo instead.');
      } else {
        setCameraError('Could not open the camera. Check browser permissions and try again, or choose a photo instead.');
      }
    } finally {
      if (isMountedRef.current) setIsOpeningCamera(false);
    }
  };

  const capturePhoto = () => {
    const video = cameraVideoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('The camera is still starting. Try capturing again in a moment.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      setCameraError('Could not capture the camera image. Please try again or choose a photo instead.');
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setPhotoUrl(canvas.toDataURL('image/jpeg', 0.88));
    setCameraError('');
    setCameraStream(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const verified = await verifyDonation(donation.id, {
        photoUrl,
        beneficiaryCount: parseInt(beneficiaryCount, 10),
        notes
      });
      if (!verified) return;

      // Fire celebratory confetti!
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });

      setSubmitted(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error(err);
      showAuthAlert(`Distribution proof could not be saved: ${err.message || 'Please try again.'}`, 'warning');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-fadeIn">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-700 to-emerald-700 p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-white/20">
              <Camera className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold">Stage 5: Upload Distribution Proof</h3>
              <p className="text-xs text-teal-100">Close the Trust Loop within 48 Hours</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-teal-100 text-teal-600 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-8 h-8 stroke-[3]" />
            </div>
            <h4 className="text-lg font-bold text-slate-900">Proof Verified & Impact Added!</h4>
            <p className="text-xs text-slate-600 max-w-sm mx-auto">
              The distribution photo and verified beneficiary count have been credited to the donor and global impact counters.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            
            {/* Beneficiary Count */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Verified Beneficiary Count (People Fed) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  required
                  value={beneficiaryCount}
                  onChange={e => setBeneficiaryCount(e.target.value)}
                  className="w-full text-xs font-mono font-bold px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <Users className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              </div>
            </div>

            {/* Photo Selection / Upload */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Food Distribution Proof Photo *
              </label>

              {/* Preview */}
              <div className="relative h-44 rounded-2xl overflow-hidden border border-slate-200 mb-2 bg-slate-100 flex items-center justify-center">
                {cameraStream ? (
                  <>
                    <video
                      ref={cameraVideoRef}
                      autoPlay
                      playsInline
                      muted
                      aria-label="Live camera preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCameraStream(null)}
                      aria-label="Close camera preview"
                      className="absolute right-2 top-2 inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/75 text-white shadow-md hover:bg-slate-950"
                    >
                      <X aria-hidden="true" className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={capturePhoto}
                      className="absolute bottom-2 left-1/2 inline-flex h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-emerald-700 px-4 text-xs font-bold text-white shadow-md hover:bg-emerald-800"
                    >
                      <Camera aria-hidden="true" className="w-4 h-4" />
                      Capture photo
                    </button>
                  </>
                ) : photoUrl ? (
                  <img src={photoUrl} alt="Proof preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="text-center text-xs text-slate-400">
                    <ImageIcon className="w-8 h-8 mx-auto mb-1 text-slate-300" />
                    Upload or select a sample photo
                  </div>
                )}
                
                {!cameraStream && (
                  <>
                    <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={openCamera}
                        disabled={isOpeningCamera}
                        className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-emerald-700/90 px-3 text-[11px] font-bold text-white shadow-md transition-colors hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-70"
                      >
                        <Camera aria-hidden="true" className="w-3.5 h-3.5" />
                        {isOpeningCamera ? 'Opening...' : 'Take photo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-slate-900/80 px-3 text-[11px] font-bold text-white shadow-md transition-colors hover:bg-slate-900"
                      >
                        <Upload aria-hidden="true" className="w-3.5 h-3.5" />
                        Choose photo
                      </button>
                    </div>
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      aria-label="Choose distribution proof photo from device"
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </>
                )}
              </div>
              {cameraError && (
                <p role="alert" className="mb-2 text-xs text-rose-700">
                  {cameraError}
                </p>
              )}

              {/* Sample Photo Presets for Demo */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Demo Presets:</span>
                {samplePhotos.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhotoUrl(s.url)}
                    className="text-[10px] font-semibold px-2 py-1 rounded-md bg-slate-100 hover:bg-teal-50 hover:text-teal-700 border border-slate-200 transition-colors"
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Distribution Notes */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Distribution Details & Community Context
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="e.g. Served hot at Sugar Mill night shelter camp with 4 volunteers."
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-600/20 transition-all flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isSubmitting ? 'Verifying...' : 'Submit Proof & Close Loop'}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}
