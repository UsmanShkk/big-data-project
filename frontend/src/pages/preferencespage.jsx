"use client"

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { getPreferences, updatePreferences, authcustomer, savedata } from "../api"
import axios from "axios"

export default function PreferencesForm() {
  const navigate = useNavigate()
  const [isAuthChecked, setIsAuthChecked] = useState(false)
  const [userID, setUserID] = useState(null)
  const [formData, setFormData] = useState({
    goal: "",
    calories_per_day: "",
    macro_ratio: { protein: "", carbs: "", fat: "" },
    restrictions: [],
    age: "",
    gender: "",
    weight_kg: "",
    height_cm: "",
    activity_level: "",
  })

  const checkAuth = async () => {
    try {
      const res = await authcustomer()
      if (!res.data.success || res.data.user?.role !== "Customer") {
        navigate("/login")
        return false
      }
      setUserID(res.data.user._id)
      return true
    } catch (err) {
      navigate("/login")
      return false
    }
  }

  useEffect(() => {
    const initAuth = async () => {
      const isAuthenticated = await checkAuth()
      if (isAuthenticated) {
        setIsAuthChecked(true)
        try {
          const res = await getPreferences()
          if (res.data.preferences) {
            setFormData(res.data.preferences)
          }
        } catch (err) {
          console.error("Error fetching preferences:", err)
        }
      }
    }
    initAuth()
  }, [navigate])

  const handleChange = (e) => {
    const { name, value } = e.target
    if (name.includes("macro_ratio.")) {
      const key = name.split(".")[1]
      setFormData((prev) => ({
        ...prev,
        macro_ratio: { ...prev.macro_ratio, [key]: value },
      }))
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }))
    }
  }

  const handleArrayChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value.split(",").map((item) => item.trim()),
    }))
  }

  const sendToAPI = async (preferencesData) => {
    console.log("user data", userID)
    const response = await axios.post("http://localhost:8001/get-prefer", preferencesData)
    await savedata(userID, response.data.parsed_data)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const res = await updatePreferences(formData)
      alert("✅ Preferences saved!")
      await sendToAPI(formData)
    } catch (err) {
      console.error("❌ Error saving:", err)
    }
  }

  if (!isAuthChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
        <div className="bg-white/95 backdrop-blur-sm p-8 rounded-2xl shadow-xl">
          <div className="flex items-center space-x-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
            <p className="text-lg font-medium text-gray-700">Checking authentication...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="min-h-screen py-6 px-4 relative"
      style={{
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.5)), url('https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.0.3')`,
        backgroundSize: "cover",
        backgroundPosition: "center center",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="max-w-4xl mx-auto">
        <div className="bg-white/60 backdrop-blur-md shadow-2xl rounded-2xl overflow-hidden border border-white/30">
          <div className="bg-white/50 backdrop-blur-sm border-b border-gray-200 p-6 text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-1">Set Your Meal Preferences</h2>
            <p className="text-gray-600 text-sm">Customize your nutrition plan for optimal results</p>
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <span className="w-2 h-2 bg-gray-500 rounded-full"></span>
                    Fitness Goal
                  </label>
                  <input
                    name="goal"
                    value={formData.goal}
                    onChange={handleChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:border-gray-500 focus:ring-2 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm hover:border-gray-400"
                    placeholder="weight_loss, muscle_gain, maintenance"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <span className="w-2 h-2 bg-gray-500 rounded-full"></span>
                    Daily Calories *
                  </label>
                  <input
                    name="calories_per_day"
                    type="number"
                    value={formData.calories_per_day}
                    onChange={handleChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:border-gray-500 focus:ring-2 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm hover:border-gray-400"
                    placeholder="2000"
                  />
                </div>

                <div className="space-y-3">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <span className="w-2 h-2 bg-gray-500 rounded-full"></span>
                    Daily Macronutrients (grams) *
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-gray-600">Protein</label>
                      <input
                        name="macro_ratio.protein"
                        type="number"
                        value={formData.macro_ratio.protein}
                        onChange={handleChange}
                        className="w-full p-2.5 border border-gray-300 rounded-md focus:border-gray-400 focus:ring-1 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm text-sm"
                        placeholder="150"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-gray-600">Carbs</label>
                      <input
                        name="macro_ratio.carbs"
                        type="number"
                        value={formData.macro_ratio.carbs}
                        onChange={handleChange}
                        className="w-full p-2.5 border border-gray-300 rounded-md focus:border-gray-400 focus:ring-1 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm text-sm"
                        placeholder="200"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-gray-600">Fat</label>
                      <input
                        name="macro_ratio.fat"
                        type="number"
                        value={formData.macro_ratio.fat}
                        onChange={handleChange}
                        className="w-full p-2.5 border border-gray-300 rounded-md focus:border-gray-400 focus:ring-1 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm text-sm"
                        placeholder="70"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-gray-700 flex items-center gap-2">
                    <span className="w-2 h-2 bg-gray-500 rounded-full"></span>
                    Dietary Restrictions
                  </label>
                  <input
                    name="restrictions"
                    value={formData.restrictions.join(", ")}
                    onChange={handleArrayChange}
                    className="w-full p-3 border border-gray-300 rounded-lg focus:border-gray-500 focus:ring-2 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm hover:border-gray-400"
                    placeholder="vegetarian, gluten-free, dairy-free"
                  />
                </div>
              </div>

              <div className="space-y-5">
                <div className="bg-white/50 backdrop-blur-sm p-5 rounded-xl border border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 bg-gray-500 rounded-full"></span>
                    Personal Information
                  </h3>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-700">Age</label>
                        <input
                          name="age"
                          type="number"
                          value={formData.age}
                          onChange={handleChange}
                          className="w-full p-2.5 border border-gray-300 rounded-md focus:border-gray-400 focus:ring-1 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm"
                          placeholder="25"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-700">Gender</label>
                        <input
                          name="gender"
                          value={formData.gender}
                          onChange={handleChange}
                          className="w-full p-2.5 border border-gray-300 rounded-md focus:border-gray-400 focus:ring-1 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm"
                          placeholder="male, female, other"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-700">Weight (kg)</label>
                        <input
                          name="weight_kg"
                          type="number"
                          value={formData.weight_kg}
                          onChange={handleChange}
                          className="w-full p-2.5 border border-gray-300 rounded-md focus:border-gray-400 focus:ring-1 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm"
                          placeholder="70"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block text-sm font-semibold text-gray-700">Height (cm)</label>
                        <input
                          name="height_cm"
                          type="number"
                          value={formData.height_cm}
                          onChange={handleChange}
                          className="w-full p-2.5 border border-gray-300 rounded-md focus:border-gray-400 focus:ring-1 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm"
                          placeholder="175"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-gray-700">Activity Level</label>
                      <input
                        name="activity_level"
                        value={formData.activity_level}
                        onChange={handleChange}
                        className="w-full p-2.5 border border-gray-300 rounded-md focus:border-gray-400 focus:ring-1 focus:ring-gray-100 transition-all duration-200 bg-white/60 backdrop-blur-sm"
                        placeholder="sedentary, lightly_active, moderately_active, very_active"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-8 pt-6 border-t border-gray-200">
              <button
                type="submit"
                className="bg-gray-800 hover:bg-gray-900 text-white p-3.5 rounded-lg transform hover:scale-[1.02] transition-all duration-200 font-semibold shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Save Preferences
              </button>

              <button
                onClick={() => navigate("/mealsplan")}
                type="button"
                className="bg-white/60 backdrop-blur-sm hover:bg-white/70 text-gray-800 border border-gray-300 hover:border-gray-400 p-3.5 rounded-lg transform hover:scale-[1.02] transition-all duration-200 font-semibold shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                  />
                </svg>
                View AI Curated Plan
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
