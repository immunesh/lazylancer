import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { changePassword } from "../redux/slices/profileSlice";
import API, { SESSION_EXPIRED, getErrorMessage } from "../utils/axios";

const Security = () => {
  const dispatch = useDispatch();

  const { data } = useSelector((state) => state.profile);
  const user = data?.user || data;

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [show, setShow] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [loading, setLoading] = useState(false);

  // 🔥 HANDLE INPUT
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 🔥 SUBMIT
  const [status, setStatus] = useState(null);

  const handleSubmit = async () => {
    const fail = (text) => setStatus({ ok: false, text });

    if (user?.provider === "google") return fail("Google users cannot change their password here");
    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      return fail("All fields are required");
    }
    if (form.newPassword !== form.confirmPassword) return fail("Passwords do not match");

    setLoading(true);
    const res = await dispatch(changePassword(form));
    setLoading(false);
    if (!changePassword.fulfilled.match(res)) return fail(res.payload);

    setStatus({ ok: true, text: "Password updated. Your other devices were signed out." });
    setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
  };

  const handleLogoutAll = async () => {
    try {
      await API.post("/auth/logout-all");
      window.dispatchEvent(new Event(SESSION_EXPIRED));
    } catch (error) {
      setStatus({ ok: false, text: getErrorMessage(error) });
    }
  };

  return (
    <div className="bg-white dark:bg-[#0a0a0a] rounded-[2rem] border border-gray-200 dark:border-[#262626] p-8 md:p-12 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-none relative overflow-hidden">
      {/* Subtle top glare */}
      <div className="hidden dark:block absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <h1 className="text-3xl md:text-4xl font-extrabold mb-8 text-gray-900 dark:text-white tracking-tight">Security</h1>

      {/* PASSWORD */}
      <div className="flex items-center gap-3 mb-6 relative z-10">
        <div className="h-8 w-1.5 bg-indigo-500 rounded-full"></div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-200 uppercase tracking-wide">Password</h2>
      </div>

      <div className="space-y-6 max-w-[700px] relative z-10">

        {/* CURRENT PASSWORD */}
        <div className="relative">
          <input
            type={show.current ? "text" : "password"}
            name="currentPassword"
            value={form.currentPassword}
            onChange={handleChange}
            placeholder="Current password"
            className="w-full p-4 rounded-xl border border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#121212] shadow-inner focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 pr-12"
          />

          <button
            onClick={() => setShow({ ...show, current: !show.current })}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            👁
          </button>
        </div>

        {/* NEW + CONFIRM */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          <div className="relative">
            <input
              type={show.new ? "text" : "password"}
              name="newPassword"
              value={form.newPassword}
              onChange={handleChange}
              placeholder="New password"
              className="w-full p-4 rounded-xl border border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#121212] shadow-inner focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 pr-12"
            />

            <button
              onClick={() => setShow({ ...show, new: !show.new })}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              👁
            </button>
          </div>

          <div className="relative">
            <input
              type={show.confirm ? "text" : "password"}
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Confirm new password"
              className="w-full p-4 rounded-xl border border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#121212] shadow-inner focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 pr-12"
            />

            <button
              onClick={() =>
                setShow({ ...show, confirm: !show.confirm })
              }
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              👁
            </button>
          </div>

        </div>

        {status && (
          <p role="status" className={`text-sm ${status.ok ? "text-green-500" : "text-red-500"}`}>
            {status.text}
          </p>
        )}

        {/* BUTTONS */}
        <div className="flex flex-col-reverse md:flex-row gap-4 pt-4">
          <button
            onClick={() =>
              setForm({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
              })
            }
            className="px-8 py-3.5 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-gray-100 font-bold hover:bg-gray-200 dark:hover:bg-white/10 active:scale-95 transition-all w-full md:w-auto"
            >
            Discard
          </button>

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold shadow-[0_4px_15px_rgba(99,102,241,0.3)] hover:shadow-[0_8px_25px_rgba(99,102,241,0.4)] active:scale-95 transition-all w-full md:w-auto disabled:opacity-50"
            >
            {loading ? "Updating..." : "Save Changes"}
          </button>
        </div>

      </div>

      {/* 🔥 SESSIONS */}
      <div className="mt-16 pt-10 border-t border-gray-200 dark:border-[#262626] relative z-10">

        <div className="flex items-center gap-3 mb-2">
          <div className="h-6 w-1.5 bg-purple-500 rounded-full"></div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-200 uppercase tracking-wide">Your sessions</h2>
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Sign out everywhere, including on this device. Use this if you lost a device or left yourself signed in somewhere.
        </p>

        <button
          type="button"
          onClick={handleLogoutAll}
          className="px-6 py-3 rounded-xl border border-red-500/40 text-red-500 text-sm font-bold hover:bg-red-500/10 transition-colors"
        >
          Log out of all devices
        </button>

      </div>
    </div>
  );
};

export default Security;