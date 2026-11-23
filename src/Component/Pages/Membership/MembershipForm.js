import React, { useState } from "react";
import Back from "../../UI/Back_button/Back";
import { useNavigate } from "react-router-dom";
import { COUNTRY_CODES, buildPhone, validateNational } from "../../../utils/phone";
import { apiErrorMessage } from "../../../utils/apiError";
import axios from "axios";

const MembershipForm = () => {
  const navigate = useNavigate(); 
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobileCode: "+248",
    mobileNumber: "",
    gender: "",
    dob: "",
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validate = () => {
    const newErrors = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!form.name.trim()) newErrors.name = "Name is required.";
    if (!form.email || !emailRegex.test(form.email))
      newErrors.email = "Valid email is required.";
    const phoneError = validateNational(form.mobileCode, form.mobileNumber);
    if (phoneError) newErrors.mobileNumber = phoneError;
    if (!form.gender) newErrors.gender = "Please select gender.";
    if (!form.dob) newErrors.dob = "Date of birth is required.";

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      // Split full name into first and last name
      const nameParts = form.name.trim().split(/\s+/);
      const Fname = nameParts[0] || "";
      const LName = nameParts.slice(1).join(" ") || "Samaj";

      const genderCode = form.gender === "male" ? "M" : "F";
      const fullContact = buildPhone(form.mobileCode, form.mobileNumber);

      // Build form data payload for FastAPI Form parameters
      const payload = new FormData();
      payload.append("Fname", Fname);
      payload.append("LName", LName);
      payload.append("Gender", genderCode);
      payload.append("Dob", form.dob);
      payload.append("Email", form.email);
      payload.append("Contact", fullContact);

      const response = await axios.post(
        `${process.env.REACT_APP_NETWORK}/registerGuest`,
        payload,
        {
          headers: {
            "Content-Type": "multipart/form-data"
          }
        }
      );

      alert(response.data.message || "Registration successful! Welcome to our community.");
      navigate(-1);
    } catch (error) {
      console.error("Registration error:", error);
      if (error.response?.status === 409) {
        setErrors({ mobileNumber: "This phone number is already registered." });
      } else if (error.response?.status === 422 && /phone/i.test(apiErrorMessage(error, ""))) {
        setErrors({ mobileNumber: "Enter a valid phone number." });
      } else {
        alert(apiErrorMessage(error, "Registration failed. Please check your inputs and try again."));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    
    <>
      <div className="bg-[#FDF8F3] items-left justify-left">
        <Back />
      </div>
      <div className="min-h-fill bg-[#FDF8F3] flex flex-col items-center justify-center px-4 pb-10">
        <h2 className="text-3xl md:text-4xl font-bold text-center text-[#292929] mb-2">
          Become A Member
        </h2>
        <p className="text-center text-gray-600 mb-8 text-sm md:text-base">
          Join our community and be part of something meaningful.
        </p>

        <form
          onSubmit={handleSubmit}
          className="bg-white shadow-[0_8px_30px_rgba(0,0,0,0.08)] rounded-2xl px-6 py-8 w-full max-w-md space-y-5"
        >
          {/* Full Name */}
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              Full Name
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F48F0F]"
            />
            {errors.name && (
              <p className="text-sm text-red-500 mt-1">{errors.name}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              E-Mail
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F48F0F]"
            />
            {errors.email && (
              <p className="text-sm text-red-500 mt-1">{errors.email}</p>
            )}
          </div>

          {/* Mobile */}
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              Mobile Number
            </label>
            <div className="flex gap-3">
              <select
                name="mobileCode"
                value={form.mobileCode}
                onChange={handleChange}
                className="w-1/3 px-2 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F48F0F] bg-white"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>{c.label}</option>
                ))}
              </select>
              <input
                type="tel"
                name="mobileNumber"
                value={form.mobileNumber}
                onChange={handleChange}
                placeholder={form.mobileCode === "+248" ? "e.g. 2500343" : "e.g. 9876543210"}
                className="w-2/3 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F48F0F]"
              />
            </div>
            {errors.mobileCode && (
              <p className="text-sm text-red-500 mt-1">{errors.mobileCode}</p>
            )}
            {errors.mobileNumber && (
              <p className="text-sm text-red-500 mt-1">{errors.mobileNumber}</p>
            )}
          </div>

          {/* Gender */}
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              Gender
            </label>
            <div className="flex items-center gap-6">
              <label className="flex items-center text-sm text-gray-700">
                <input
                  type="radio"
                  name="gender"
                  value="male"
                  onChange={handleChange}
                  checked={form.gender === "male"}
                  className="mr-2"
                />
                Male
              </label>
              <label className="flex items-center text-sm text-gray-700">
                <input
                  type="radio"
                  name="gender"
                  value="female"
                  onChange={handleChange}
                  checked={form.gender === "female"}
                  className="mr-2"
                />
                Female
              </label>
            </div>
            {errors.gender && (
              <p className="text-sm text-red-500 mt-1">{errors.gender}</p>
            )}
          </div>

          {/* Date of Birth */}
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              Date Of Birth
            </label>
            <input
              type="date"
              name="dob"
              value={form.dob}
              onChange={handleChange}
              max={new Date().toISOString().split("T")[0]}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#F48F0F]"
            />
            {errors.dob && (
              <p className="text-sm text-red-500 mt-1">{errors.dob}</p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#F48F0F] hover:bg-[#e1810c] text-white font-semibold w-full py-3 rounded-lg transition duration-200 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? "Registering..." : "Submit"}
          </button>
        </form>
      </div>
    </>
  );
};

export default MembershipForm;
