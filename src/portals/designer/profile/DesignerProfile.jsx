import { useEffect, useState } from "react";
import { designerApi } from "../designerApi";
import { Card } from "../../../shared/ui/NumberCards";
import { OnOff } from "../../../shared/ui/ListBar";
import { PanelRow } from "../../../shared/ui/SidePanel";
import { Alert, Avatar, Button, Field, Input } from "../../../shared/ui/ui";

const FIELDS = [
  { key: "name", label: "Name", required: true },
  { key: "email", label: "Email", type: "email" },
  { key: "city", label: "City" },
  { key: "address", label: "Address" },
  { key: "pinCode", label: "PIN code", type: "number" },
];

const emptyForm = {
  name: "",
  email: "",
  address: "",
  city: "",
  pinCode: "",
};

const DesignerProfile = () => {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await designerApi.getProfile();
      if (res?.success && res.data) {
        setProfile(res.data);
        setForm({
          name: res.data.name || "",
          email: res.data.email || "",
          address: res.data.address || "",
          city: res.data.city || "",
          pinCode: res.data.pinCode != null ? String(res.data.pinCode) : "",
        });
      }
    } catch (e) {
      setError(e?.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      let body;
      if (file) {
        body = new FormData();
        body.append("name", form.name);
        body.append("email", form.email);
        body.append("address", form.address);
        body.append("city", form.city);
        body.append("pinCode", form.pinCode ? String(Number(form.pinCode) || 0) : "0");
        body.append("profileImage", file);
      } else {
        body = {
          name: form.name,
          email: form.email,
          address: form.address,
          city: form.city,
          pinCode: form.pinCode ? Number(form.pinCode) : 0,
        };
      }
      const res = await designerApi.updateProfile(body);
      if (res?.success) {
        setSuccess("Profile updated.");
        setFile(null);
        await load();
      }
    } catch (e) {
      setError(e?.message || "Update failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <h1>Profile</h1>
      {error ? <Alert>{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}
      {loading && !profile ? (
        <p className="py-10 text-center text-[13px] text-muted">Loading…</p>
      ) : (
        <div className="grid items-start gap-2.5 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <Card title="My account">
            <div className="flex items-center gap-3 pb-2">
              {profile?.profileImage ? (
                <img src={profile.profileImage} alt="" className="size-12 rounded-full border border-line object-cover" />
              ) : (
                <Avatar name={profile?.name || "Designer"} size={48} />
              )}
              <p className="font-semibold text-ink">{profile?.name || "—"}</p>
            </div>
            <div className="divide-y divide-line">
              <PanelRow label="Employee ID">{profile?.employeeId || "—"}</PanelRow>
              <PanelRow label="Phone">{[profile?.countryCode, profile?.phoneNumber].filter(Boolean).join(" ") || "—"}</PanelRow>
              <PanelRow label="Phone check"><OnOff on={profile?.isNumberVerified} yes="Verified" no="Pending" /></PanelRow>
              <PanelRow label="Account"><OnOff on={profile?.isActive} /></PanelRow>
            </div>
          </Card>
          <Card title="Change my details">
            <form onSubmit={onSubmit} className="space-y-2.5">
              <div className="grid gap-2.5 sm:grid-cols-2">
                {FIELDS.map(({ key, label, type = "text", required }) => (
                  <Field key={key} label={label} required={required} htmlFor={`designer-${key}`}>
                    <Input
                      id={`designer-${key}`}
                      type={type}
                      required={required}
                      value={form[key]}
                      onChange={(e) => setForm((s) => ({ ...s, [key]: e.target.value }))}
                    />
                  </Field>
                ))}
                <Field label="New photo" htmlFor="designer-photo">
                  <input
                    id="designer-photo"
                    type="file"
                    accept="image/*"
                    className="w-full text-[12px] text-muted file:mr-2 file:h-8 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:font-medium file:text-ink"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </Field>
              </div>
              <div className="flex justify-end">
                <Button type="submit" loading={saving}>Save changes</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default DesignerProfile;
