import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Camera } from "lucide-react";
import { Alert, Avatar, ErrorState, Field, Input } from "../../../shared/ui/ui";
import { driverGetProfile, driverUpdateProfile } from "../driverApi";
import { DriverPage, bigButton, bigButtonLight } from "../layout/DriverPage";
import { anyErrorText } from "../../../shared/api/errorText";

const FIELDS = [
  { key: "name", label: "Name", required: true },
  { key: "email", label: "Email", type: "email" },
  { key: "address", label: "Address" },
  { key: "city", label: "City", half: true },
  { key: "pinCode", label: "PIN code", half: true, inputMode: "numeric", clean: (v) => v.replace(/\D/g, "").slice(0, 6) },
  { key: "licenseNumber", label: "Licence number", required: true },
  { key: "licenseExpiry", label: "Licence valid until", type: "date" },
  { key: "bikeNumber", label: "Bike number", required: true, placeholder: "AB12CD1234" },
  { key: "bikeBrand", label: "Bike brand", half: true },
  { key: "bikeModel", label: "Bike model", half: true },
];

const formatDateForInput = (dateVal) => {
  if (!dateVal) return "";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

export default function EditProfileScreen() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    address: "",
    city: "",
    pinCode: "",
    licenseNumber: "",
    licenseExpiry: "",
    bikeNumber: "",
    bikeModel: "",
    bikeBrand: "",
  });
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [profileImageUrl, setProfileImageUrl] = useState("");
  const [licenseImageFile, setLicenseImageFile] = useState(null);

  useEffect(() => {
    if (!profileImageFile) return undefined;
    const url = URL.createObjectURL(profileImageFile);
    setProfileImageUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [profileImageFile]);

  useEffect(() => {
    let cancelled = false;
    driverGetProfile()
      .then((res) => {
        if (cancelled) return;
        const data = res?.data ?? res ?? {};
        setProfile(data);
        setForm({
          name: data.name ?? "",
          email: data.email ?? "",
          address: data.address ?? "",
          city: data.city ?? "",
          pinCode: data.pinCode ? String(data.pinCode) : "",
          licenseNumber: data.licenseNumber ?? "",
          licenseExpiry: formatDateForInput(data.licenseExpiry),
          bikeNumber: data.bikeNumber ?? "",
          bikeModel: data.bikeModel ?? "",
          bikeBrand: data.bikeBrand ?? "",
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setError(anyErrorText(err, "Failed to load profile"));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name?.trim()) {
      setError("Name is required");
      return;
    }
    if (!form.licenseNumber?.trim()) {
      setError("License number is required");
      return;
    }
    if (!form.bikeNumber?.trim()) {
      setError("Bike number is required");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("name", form.name.trim());
      if (form.email?.trim()) fd.append("email", form.email.trim());
      if (form.address?.trim()) fd.append("address", form.address.trim());
      if (form.city?.trim()) fd.append("city", form.city.trim());
      if (form.pinCode?.trim()) fd.append("pinCode", form.pinCode.trim());
      fd.append("licenseNumber", form.licenseNumber.trim());
      if (form.licenseExpiry) fd.append("licenseExpiry", form.licenseExpiry);
      fd.append("bikeNumber", form.bikeNumber.trim());
      if (form.bikeModel?.trim()) fd.append("bikeModel", form.bikeModel.trim());
      if (form.bikeBrand?.trim()) fd.append("bikeBrand", form.bikeBrand.trim());
      if (profileImageFile) fd.append("profileImage", profileImageFile);
      if (licenseImageFile) fd.append("licenseImage", licenseImageFile);

      await driverUpdateProfile(fd);
      navigate("/driver/profile", { replace: true });
    } catch (err) {
      setError(anyErrorText(err, "Failed to update profile"));
    } finally {
      setSaving(false);
    }
  };

  const toProfile = () => navigate("/driver/profile");
  if (loading || (error && !profile)) {
    return (
      <DriverPage title="Edit profile" onBack={toProfile}>
        {loading ? <p className="py-10 text-center text-[13px] text-muted">Loading…</p> : <ErrorState title="Could not load your profile" message={error} />}
      </DriverPage>
    );
  }

  const picture = profileImageUrl || profile?.profileImage;
  return (
    <DriverPage title="Edit profile" onBack={toProfile}>
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <section className="space-y-3 rounded-xl border border-line bg-paper p-3 shadow-card">
          <label className="flex w-fit cursor-pointer items-center gap-3">
            {picture ? (
              <img src={picture} alt="" className="size-16 rounded-full border border-line object-cover" />
            ) : (
              <Avatar name={form.name || "Driver"} size={64} />
            )}
            <span className="flex items-center gap-1.5 text-[13px] font-medium text-ink"><Camera size={15} aria-hidden /> Change photo</span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => setProfileImageFile(e.target.files?.[0] ?? null)} />
          </label>
          <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
            {FIELDS.map(({ key, label, half, required, clean = (v) => v, ...input }) => (
              <Field key={key} label={label} required={required} htmlFor={`driver-${key}`} className={half ? "" : "col-span-2"}>
                <Input
                  id={`driver-${key}`}
                  value={form[key]}
                  onChange={(e) => handleChange(key, clean(e.target.value))}
                  style={{ height: "2.75rem" }}
                  {...input}
                />
              </Field>
            ))}
          </div>
          <Field label="Licence picture" htmlFor="driver-licence-picture" hint={profile?.licenseImage && !licenseImageFile ? "We have a picture. Choose a new one to replace it." : undefined}>
            <input
              id="driver-licence-picture"
              type="file"
              accept="image/*"
              onChange={(e) => setLicenseImageFile(e.target.files?.[0] ?? null)}
              className="w-full text-[13px] text-muted file:mr-3 file:h-9 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:font-medium file:text-ink"
            />
          </Field>
        </section>
        {error ? <Alert>{error}</Alert> : null}
        <button type="submit" disabled={saving} className={bigButton}>{saving ? "Saving…" : "Save changes"}</button>
        <button type="button" onClick={toProfile} className={bigButtonLight}>Cancel</button>
      </form>
    </DriverPage>
  );
}
