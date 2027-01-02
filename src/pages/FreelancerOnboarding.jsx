import { useState } from "react";

function FreelancerOnboarding() {
  const [form, setForm] = useState({
    name: "",
    skills: "",
    experience: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    alert(`Welcome ${form.name}! Your freelancer profile is ready.`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-lg">
        <h1 className="text-3xl font-bold mb-2">Start Freelancing</h1>

        <p className="mb-6">
          Create your freelancer profile and start finding projects.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            name="name"
            placeholder="Your Name"
            value={form.name}
            onChange={handleChange}
            className="w-full border p-3 rounded"
            required
          />

          <input
            name="skills"
            placeholder="Your Skills"
            value={form.skills}
            onChange={handleChange}
            className="w-full border p-3 rounded"
            required
          />

          <input
            name="experience"
            placeholder="Experience"
            value={form.experience}
            onChange={handleChange}
            className="w-full border p-3 rounded"
            required
          />

          <button
            type="submit"
            className="w-full bg-black text-white p-3 rounded"
          >
            Create Profile
          </button>
        </form>
      </div>
    </div>
  );
}

export default FreelancerOnboarding;