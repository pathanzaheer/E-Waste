import React, { useState, useEffect, useRef } from 'react';
import { User, EwasteItem, DeviceType, EwasteStatus } from '../types';
import { BackendService } from '../services/mockBackend';
import { analyzeEwasteImages, fileToBase64 } from '../services/aiService';
import { Camera, Upload, QrCode, CheckCircle, Truck, Loader2, Wand2, Smartphone, AlertTriangle, MapPin, XCircle } from 'lucide-react';
import DPPModal from './DPPModal';

interface CitizenViewProps {
  user: User;
}

const CitizenView: React.FC<CitizenViewProps> = ({ user }) => {
  const [myItems, setMyItems] = useState<EwasteItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [viewingDPP, setViewingDPP] = useState<EwasteItem | null>(null);
  
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [deviceType, setDeviceType] = useState<DeviceType>(DeviceType.SMARTPHONE);
  const [model, setModel] = useState('');
  const [age, setAge] = useState<number>(2);
  const [condition, setCondition] = useState<EwasteItem['condition']>('Good');
  const [power, setPower] = useState(true);
  const [battery, setBattery] = useState<EwasteItem['batteryStatus']>('Normal');
  const [aiAnalysisText, setAiAnalysisText] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<'High' | 'Medium' | 'Low' | null>(null);
  const [submitResult, setSubmitResult] = useState<{success: boolean; message: string} | null>(null);
  
  // Image State
  const [frontImage, setFrontImage] = useState<File | null>(null);
  const [backImage, setBackImage] = useState<File | null>(null);
  const [frontPreview, setFrontPreview] = useState<string | null>(null);
  const [backPreview, setBackPreview] = useState<string | null>(null);

  const refreshItems = async () => {
    const items = await BackendService.getItemsByCitizen(user.id);
    setMyItems(items);
  };

  useEffect(() => {
    refreshItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  // Trigger analysis when both images are set
  useEffect(() => {
    if (frontImage && backImage) {
        performAnalysis();
    }
  }, [frontImage, backImage]);

  const performAnalysis = async () => {
    if (!frontImage || !backImage) return;
    setIsAnalyzing(true);
    setAiAnalysisText('Validating images and checking condition...');
    setValidationError(null);
    setConfidence(null);
    setSubmitResult(null);

    try {
        const analysis = await analyzeEwasteImages(frontImage, backImage);
        
        if (!analysis.isValid) {
            setValidationError(analysis.validationMessage);
            setAiAnalysisText('');
            // Do not populate fields if invalid
        } else {
            setDeviceType(analysis.type);
            setModel(analysis.model);
            setAge(analysis.ageYears);
            setCondition(analysis.condition);
            setPower(analysis.powerStatus);
            setBattery(analysis.batteryStatus);
            setAiAnalysisText(analysis.detailedAnalysis || 'Analysis Complete');
            setConfidence(analysis.confidence);
        }
    } catch (error) {
        console.error(error);
        setAiAnalysisText('');
        setValidationError('Analysis failed. Please try again or fill details manually.');
    } finally {
        setIsAnalyzing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'front' | 'back') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    // Reset analysis state on new upload
    setValidationError(null);
    setConfidence(null);
    setAiAnalysisText('');
    setSubmitResult(null);

    if (type === 'front') {
        setFrontImage(file);
        setFrontPreview(previewUrl);
    } else {
        setBackImage(file);
        setBackPreview(previewUrl);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validationError) {
        setSubmitResult({success: false, message: "Please fix image validation errors."});
        return;
    }
    if (!frontImage || !backImage) {
        setSubmitResult({success: false, message: "Both Front and Back images are required."});
        return;
    }

    setIsSubmitting(true);
    setSubmitResult(null);
    
    try {
      // Convert images to Base64 to ensure they are stored correctly in DB and accessible by Municipal View
      // Note: We prepend the data URI scheme because fileToBase64 returns raw base64.
      const frontB64 = `data:${frontImage.type};base64,${await fileToBase64(frontImage)}`;
      const backB64 = `data:${backImage.type};base64,${await fileToBase64(backImage)}`;

      await BackendService.addItem({
        citizenId: user.id,
        type: deviceType,
        model: model || 'Generic Device',
        ageYears: age,
        condition: condition,
        powerStatus: power,
        batteryStatus: battery,
        imageUrl: frontB64,
        backImageUrl: backB64,
      }, user.name);
      
      // Reset Form
      setModel('');
      setFrontImage(null);
      setBackImage(null);
      setFrontPreview(null);
      setBackPreview(null);
      setAiAnalysisText('');
      setValidationError(null);
      setConfidence(null);
      
      setSubmitResult({success: true, message: "Device submitted successfully! Pickup scheduled."});
      await refreshItems();
    } catch (e: any) {
      console.error("Error submitting", e);
      setSubmitResult({success: false, message: `Submission failed: ${e.message || 'Unknown error'}`});
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkGiven = async (id: string) => {
    await BackendService.markAsGiven(id, user.name);
    refreshItems();
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-700 rounded-2xl p-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold mb-2">Welcome back, {user.name}</h1>
        <p className="opacity-90">Contribute to the circular economy. Schedule your e-waste collection today.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Submission Form */}
        <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-md border border-gray-100 h-fit">
          <div className="flex items-center gap-2 mb-6 text-green-800">
            <Camera className="w-6 h-6" />
            <h2 className="text-xl font-bold">Add New Device</h2>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Dual Image Upload Area */}
            <div className="grid grid-cols-2 gap-3">
                {/* Front Image */}
                <div 
                    onClick={() => frontInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-lg p-2 text-center cursor-pointer transition relative overflow-hidden h-32 flex flex-col items-center justify-center
                        ${frontPreview ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:bg-gray-50'}`}
                >
                    <input type="file" accept="image/*" ref={frontInputRef} className="hidden" onChange={(e) => handleFileChange(e, 'front')} />
                    {frontPreview ? (
                        <img src={frontPreview} alt="Front" className="w-full h-full object-contain" />
                    ) : (
                        <>
                            <Smartphone className="w-6 h-6 text-gray-400 mb-1" />
                            <span className="text-xs font-bold text-gray-500">Front View</span>
                        </>
                    )}
                </div>

                {/* Back Image */}
                <div 
                    onClick={() => backInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-lg p-2 text-center cursor-pointer transition relative overflow-hidden h-32 flex flex-col items-center justify-center
                        ${backPreview ? 'border-green-500 bg-green-50' : 'border-gray-300 hover:bg-gray-50'}`}
                >
                    <input type="file" accept="image/*" ref={backInputRef} className="hidden" onChange={(e) => handleFileChange(e, 'back')} />
                    {backPreview ? (
                        <img src={backPreview} alt="Back" className="w-full h-full object-contain" />
                    ) : (
                        <>
                            <Smartphone className="w-6 h-6 text-gray-400 mb-1" />
                            <span className="text-xs font-bold text-gray-500">Back View</span>
                        </>
                    )}
                </div>
            </div>

            {/* Analysis Status */}
            {isAnalyzing ? (
                <div className="bg-blue-50 p-3 rounded-lg flex items-center gap-3 text-blue-700 text-sm">
                    <Loader2 className="w-5 h-5 animate-spin flex-shrink-0" />
                    <div>
                        <p className="font-bold">AI Analyzing Condition...</p>
                        <p className="text-xs opacity-75">Verifying views and physical state.</p>
                    </div>
                </div>
            ) : validationError ? (
                <div className="bg-red-50 p-3 rounded-lg border border-red-100 flex gap-3 text-red-800">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-xs font-bold uppercase mb-1">Image Validation Failed</p>
                        <p className="text-sm leading-snug">{validationError}</p>
                    </div>
                </div>
            ) : aiAnalysisText && (
                <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                    <div className="flex justify-between items-start mb-1">
                        <div className="flex items-center gap-2">
                            <Wand2 className="w-4 h-4 text-green-600" />
                            <span className="text-xs font-bold text-green-800 uppercase">AI Assessment</span>
                        </div>
                        {confidence && (
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border 
                                ${confidence === 'High' ? 'bg-green-100 border-green-200 text-green-700' : 'bg-yellow-100 border-yellow-200 text-yellow-700'}`}>
                                {confidence} Confidence
                            </span>
                        )}
                    </div>
                    <p className="text-sm text-green-900 leading-relaxed whitespace-pre-wrap">
                        {aiAnalysisText}
                    </p>
                </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Device Type</label>
              <select 
                className="w-full border rounded-lg p-2 bg-gray-50 focus:ring-2 focus:ring-green-500 outline-none"
                value={deviceType}
                onChange={(e) => setDeviceType(e.target.value as DeviceType)}
              >
                {Object.values(DeviceType).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Model Name</label>
              <input 
                type="text" 
                required 
                placeholder="e.g. iPhone 12"
                className="w-full border rounded-lg p-2 bg-gray-50 focus:ring-2 focus:ring-green-500 outline-none"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Age (Years)</label>
                <input 
                  type="number" 
                  min="0"
                  className="w-full border rounded-lg p-2 bg-gray-50 focus:ring-2 focus:ring-green-500 outline-none"
                  value={age}
                  onChange={(e) => setAge(parseInt(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Condition</label>
                <select 
                  className="w-full border rounded-lg p-2 bg-gray-50 focus:ring-2 focus:ring-green-500 outline-none"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as EwasteItem['condition'])}
                >
                  <option value="Like New">Like New</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Poor">Poor</option>
                  <option value="Broken">Broken</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-4 py-2">
               <label className="flex items-center gap-2 cursor-pointer">
                 <input 
                   type="checkbox" 
                   checked={power} 
                   onChange={(e) => setPower(e.target.checked)}
                   className="w-4 h-4 text-green-600 rounded focus:ring-green-500"
                 />
                 <span className="text-sm text-gray-700">Powers On?</span>
               </label>
            </div>

            {/* Submission Status Message */}
            {submitResult && (
                <div className={`p-4 rounded-lg flex items-start gap-3 ${submitResult.success ? 'bg-green-100 text-green-900' : 'bg-red-100 text-red-900'}`}>
                    {submitResult.success ? <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" /> : <XCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                    <div>
                        <p className="font-bold text-sm">{submitResult.success ? 'Success' : 'Error'}</p>
                        <p className="text-sm">{submitResult.message}</p>
                    </div>
                </div>
            )}

            <button 
              type="submit" 
              disabled={isSubmitting || isAnalyzing || !frontImage || !backImage || !!validationError}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg shadow transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Processing...
                </>
              ) : 'Submit Device'}
            </button>
            {(!frontImage || !backImage) && (
                <p className="text-center text-xs text-red-500">
                    * Please upload both Front and Back photos to submit.
                </p>
            )}
          </form>
        </div>

        {/* My List */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <QrCode className="w-6 h-6 text-green-600" />
            My Digital Product Passports
          </h2>
          
          <div className="space-y-4">
            {myItems.length === 0 && (
              <div className="text-center p-12 bg-gray-50 rounded-xl border border-dashed">
                <p className="text-gray-500">No devices submitted yet.</p>
              </div>
            )}
            
            {myItems.map(item => (
              <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center">
                <img src={item.imageUrl} alt={item.type} className="w-20 h-20 object-cover rounded-lg bg-gray-100" />
                
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-gray-900">{item.type} - {item.model}</h3>
                      <p className="text-xs text-gray-500 font-mono">{item.id}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      item.status === EwasteStatus.SCHEDULED ? 'bg-yellow-100 text-yellow-800' :
                      item.status === EwasteStatus.VERIFIED ? 'bg-green-100 text-green-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {item.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  
                  <div className="mt-2 flex gap-4 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                       <Truck className="w-3 h-3" /> 
                       Collection: {new Date(item.collectionDate).toLocaleDateString()}
                    </span>
                    <span className="font-semibold text-green-700">
                      Est. Value: ₹{item.estimatedValue.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2 min-w-[140px]">
                   <button 
                     onClick={() => setViewingDPP(item)}
                     className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium transition"
                   >
                     View Passport
                   </button>
                   
                   {(item.status === EwasteStatus.SCHEDULED || item.status === EwasteStatus.PRIORITY_COLLECTION) && (
                     <button 
                       onClick={() => handleMarkGiven(item.id)}
                       className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium flex items-center justify-center gap-2 shadow-sm transition"
                     >
                       <CheckCircle className="w-4 h-4" />
                       Mark Given
                     </button>
                   )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <DPPModal item={viewingDPP} onClose={() => setViewingDPP(null)} />
    </div>
  );
};

export default CitizenView;