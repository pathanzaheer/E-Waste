import React from 'react';
import { EwasteItem, Classification } from '../types';
import { X, CheckCircle, AlertTriangle, Recycle, RefreshCw, AlertCircle } from 'lucide-react';

interface VerificationModalProps {
  item: EwasteItem | null;
  onConfirm: (classification: Classification, condition: string) => void;
  onClose: () => void;
}

const VerificationModal: React.FC<VerificationModalProps> = ({ item, onConfirm, onClose }) => {
  if (!item) return null;

  const isAiRefurbish = item.classification === Classification.REFURBISH;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto flex flex-col">
        
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b bg-gray-50">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Municipal Decision Gateway</h2>
            <p className="text-sm text-gray-600 mt-1">
                Resource ID: <span className="font-mono font-bold text-blue-600">{item.id}</span>
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition">
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        <div className="flex-1 p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Left Col: Visual Evidence */}
            <div className="space-y-4">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-blue-600" /> 
                    Visual Verification
                </h3>
                
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <span className="text-xs font-bold text-gray-500 uppercase">Front View</span>
                        <div className="border-2 border-gray-200 rounded-lg overflow-hidden h-48 bg-gray-50">
                            <img src={item.imageUrl} alt="Front" className="w-full h-full object-contain" />
                        </div>
                    </div>
                    <div className="space-y-1">
                        <span className="text-xs font-bold text-gray-500 uppercase">Back View</span>
                        <div className="border-2 border-gray-200 rounded-lg overflow-hidden h-48 bg-gray-50 flex items-center justify-center">
                            {item.backImageUrl ? (
                                <img src={item.backImageUrl} alt="Back" className="w-full h-full object-contain" />
                            ) : (
                                <div className="text-center p-2 text-gray-400">
                                    <AlertTriangle className="w-8 h-8 mx-auto mb-1 opacity-50" />
                                    <span className="text-xs">No Back Image</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 text-sm text-blue-900">
                    <p className="font-bold mb-1">Administrator Instruction:</p>
                    <ul className="list-disc pl-4 space-y-1 opacity-90">
                        <li>Verify if the device matches the "Good" or "Damaged" criteria.</li>
                        <li>Check screen integrity, body bends, and missing parts.</li>
                        <li>Select the binding final status below.</li>
                    </ul>
                </div>
            </div>

            {/* Right Col: Data & Decision */}
            <div className="space-y-6">
                
                {/* AI & User Data */}
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-3">
                    <div className="flex justify-between border-b border-gray-200 pb-2">
                        <span className="text-gray-500 text-sm">Citizen Claim</span>
                        <span className="font-semibold text-gray-800">{item.condition}</span>
                    </div>
                    <div className="flex justify-between border-b border-gray-200 pb-2">
                        <span className="text-gray-500 text-sm">AI Assessment</span>
                        <span className={`font-semibold ${isAiRefurbish ? 'text-green-600' : 'text-orange-600'}`}>
                            {isAiRefurbish ? 'Likely Good (Refurbish)' : 'Likely Damaged (Recycle)'}
                        </span>
                    </div>
                     <div className="flex justify-between">
                        <span className="text-gray-500 text-sm">Device Type</span>
                        <span className="font-semibold text-gray-800">{item.type} - {item.model}</span>
                    </div>
                </div>

                {/* Final Decision Area */}
                <div className="pt-2">
                    <h3 className="font-bold text-gray-900 mb-3">Final Decision (Strict & Binding)</h3>
                    
                    <div className="grid grid-cols-1 gap-4">
                        {/* REFURBISH OPTION */}
                        <button 
                            onClick={() => onConfirm(Classification.REFURBISH, 'Good Condition')}
                            className={`group flex items-center justify-between p-4 rounded-xl border-2 transition-all text-left relative overflow-hidden
                                ${isAiRefurbish 
                                    ? 'border-green-500 bg-green-50 ring-2 ring-green-200' 
                                    : 'border-gray-200 hover:border-green-400 hover:bg-green-50'
                                }`}
                        >
                            {isAiRefurbish && (
                                <div className="absolute top-0 right-0 bg-green-500 text-white text-[10px] px-2 py-0.5 font-bold uppercase rounded-bl-lg">
                                    AI Recommended
                                </div>
                            )}
                            <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-full transition ${isAiRefurbish ? 'bg-green-200' : 'bg-gray-100 group-hover:bg-green-100'}`}>
                                    <RefreshCw className={`w-6 h-6 ${isAiRefurbish ? 'text-green-800' : 'text-gray-500 group-hover:text-green-700'}`} />
                                </div>
                                <div>
                                    <p className="font-bold text-green-900 text-lg">Mark for Refurbishment</p>
                                    <p className="text-xs text-green-700">Condition Verified: Good</p>
                                    {!isAiRefurbish && <p className="text-xs text-green-600 font-bold mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3"/> Overrides AI Assessment</p>}
                                </div>
                            </div>
                            <div className="text-xs font-mono bg-white px-2 py-1 rounded border border-green-200 text-green-800 hidden sm:block">
                                ROUTE TO REUSE
                            </div>
                        </button>

                        {/* RECYCLE OPTION */}
                        <button 
                            onClick={() => onConfirm(Classification.RECYCLE, 'Damaged / End of Life')}
                            className={`group flex items-center justify-between p-4 rounded-xl border-2 transition-all text-left relative overflow-hidden
                                ${!isAiRefurbish 
                                    ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-200' 
                                    : 'border-gray-200 hover:border-orange-400 hover:bg-orange-50'
                                }`}
                        >
                            {!isAiRefurbish && (
                                <div className="absolute top-0 right-0 bg-orange-500 text-white text-[10px] px-2 py-0.5 font-bold uppercase rounded-bl-lg">
                                    AI Recommended
                                </div>
                            )}
                            <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-full transition ${!isAiRefurbish ? 'bg-orange-200' : 'bg-gray-100 group-hover:bg-orange-100'}`}>
                                    <Recycle className={`w-6 h-6 ${!isAiRefurbish ? 'text-orange-800' : 'text-gray-500 group-hover:text-orange-700'}`} />
                                </div>
                                <div>
                                    <p className="font-bold text-orange-900 text-lg">Mark for Recycling</p>
                                    <p className="text-xs text-orange-700">Condition Verified: Damaged</p>
                                    {isAiRefurbish && <p className="text-xs text-orange-600 font-bold mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3"/> Overrides AI Assessment</p>}
                                </div>
                            </div>
                            <div className="text-xs font-mono bg-white px-2 py-1 rounded border border-orange-200 text-orange-800 hidden sm:block">
                                ROUTE TO RECYCLER
                            </div>
                        </button>
                    </div>
                    
                    <p className="text-xs text-gray-400 mt-4 text-center">
                        * This decision is final and will be permanently logged in the Digital Product Passport.
                    </p>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default VerificationModal;