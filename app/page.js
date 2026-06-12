// app/page.js - Bavaria Plant Pal
// Plant identification app using Google Gemini AI

'use client';

import { useState, useRef } from 'react';

// Gemini API Key from environment variables
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

export default function Home() {
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  // Handle image selection
  const handleImageSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result);
        setResult(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  // Identify plant using Gemini API
  const identifyPlant = async () => {
    if (!image) return;
    
    setLoading(true);
    setError(null);
    
    // Extract base64 image data
    const base64Data = image.split(',')[1];
    
    // Prompt for Gemini - asking for JSON response
    const prompt = `Identify this plant from the image. Return ONLY valid JSON format, no additional text:

{
  "name": "Common name of the plant in English",
  "scientific": "Scientific name (Genus species)",
  "confidence": 85,
  "edible": "Edible or Poisonous or Not edible or Unknown",
  "warning": "One sentence safety warning",
  "description": "One sentence plant description"
}

If no plant is detected, set name to "No plant detected" and confidence to 0.`;

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: "image/jpeg",
                    data: base64Data
                  }
                }
              ]
            }]
          })
        }
      );

      const data = await response.json();
      console.log("API Response:", data);
      
      if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
        let text = data.candidates[0].content.parts[0].text;
        // Clean up markdown code blocks if present
        text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        const parsed = JSON.parse(text);
        setResult(parsed);
      } else if (data.error) {
        setError(`API Error: ${data.error.message}`);
      } else {
        setError("Failed to identify. Please try a clearer photo.");
      }
    } catch (err) {
      console.error("Error:", err);
      setError(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white p-4">
      <div className="max-w-md mx-auto">
        {/* Header */}
        <h1 className="text-3xl font-bold text-center text-green-700 mb-2">
          🌿 Bavaria Plant Pal
        </h1>
        <p className="text-center text-gray-600 mb-6">
          Identify plants in Bavaria
        </p>

        {/* Upload Button */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-4">
          <button
            onClick={() => fileInputRef.current.click()}
            className="w-full bg-green-600 text-white py-3 rounded-xl font-semibold text-lg hover:bg-green-700 transition"
          >
            📸 Take Photo or Upload
          </button>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            ref={fileInputRef}
            onChange={handleImageSelect}
            className="hidden"
          />
        </div>

        {/* Image Preview */}
        {image && (
          <div className="bg-white rounded-xl shadow-lg p-4 mb-4">
            <img src={image} alt="Plant preview" className="w-full rounded-lg" />
            <button
              onClick={identifyPlant}
              disabled={loading}
              className="w-full mt-4 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition disabled:bg-gray-400"
            >
              {loading ? '🔍 Identifying...' : '🌱 Identify Plant'}
            </button>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Identification Result */}
        {result && (
          <div className="bg-white rounded-xl shadow-lg p-5">
            <h2 className="text-2xl font-bold text-green-800 mb-1">{result.name}</h2>
            <p className="text-gray-600 italic mb-3">{result.scientific}</p>
            
            {/* Confidence Badge */}
            <div className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm mb-3">
              Confidence: {result.confidence}%
            </div>

            {/* Edibility Warning */}
            <div className={`p-3 rounded-lg mb-3 ${
              result.edible === 'Edible' ? 'bg-green-100' : 
              result.edible === 'Poisonous' ? 'bg-red-100' : 'bg-yellow-100'
            }`}>
              <p className="font-semibold">
                🍽️ Edibility: {result.edible}
              </p>
              <p className="text-sm mt-1">
                ⚠️ {result.warning}
              </p>
            </div>

            {/* Description */}
            <p className="text-gray-700 mb-4">
              {result.description}
            </p>

            {/* Google Images Link */}
            <a 
              href={`https://www.google.com/search?q=${encodeURIComponent(result.name + ' plant')}&tbm=isch`}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center text-blue-600 py-2 border rounded-lg hover:bg-gray-50"
            >
              🔍 Search on Google Images
            </a>

            {/* Feedback Button */}
            <button
              className="w-full mt-3 text-sm text-gray-400 py-2 border rounded-lg hover:bg-gray-50"
            >
              ❌ This identification is wrong
            </button>
          </div>
        )}
      </div>
    </div>
  );
}