import { useEffect, useState, type FormEvent } from "react";
import { Check, Lock, Phone, Save } from "lucide-react";
import { api } from "../services/api";

interface Contact {
  whatsappNumber: string;
  whatsappMessage: string;
}

// Admin Settings: change the sign-in password and the store contact number.
export function AdminSettings() {
  // --- Contact (WhatsApp number + message) ---
  const [contact, setContact] = useState<Contact | null>(null);
  const [number, setNumber] = useState("");
  const [whatsMessage, setWhatsMessage] = useState("");
  const [contactBusy, setContactBusy] = useState(false);
  const [contactError, setContactError] = useState("");
  const [contactOk, setContactOk] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api<Contact>("/admin/contact", { signal: controller.signal })
      .then((data) => {
        setContact(data);
        setNumber(data.whatsappNumber);
        setWhatsMessage(data.whatsappMessage);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setContactError(error.message);
      });
    return () => controller.abort();
  }, []);

  async function saveContact(event: FormEvent) {
    event.preventDefault();
    setContactBusy(true);
    setContactError("");
    setContactOk("");
    try {
      const data = await api<Contact>("/admin/contact", {
        method: "PUT",
        body: { whatsappNumber: number, whatsappMessage: whatsMessage },
      });
      setContact(data);
      setNumber(data.whatsappNumber);
      setWhatsMessage(data.whatsappMessage);
      setContactOk(
        data.whatsappNumber
          ? "Numéro enregistré. Il est affiché sur la boutique."
          : "Numéro effacé : le bouton WhatsApp est masqué sur la boutique.",
      );
    } catch (error) {
      setContactError((error as Error).message);
    } finally {
      setContactBusy(false);
    }
  }

  // --- Password ---
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdError, setPwdError] = useState("");
  const [pwdOk, setPwdOk] = useState("");

  async function savePassword(event: FormEvent) {
    event.preventDefault();
    setPwdError("");
    setPwdOk("");
    if (next.length < 12) {
      setPwdError("Le nouveau mot de passe doit contenir au moins 12 caractères.");
      return;
    }
    if (next !== confirm) {
      setPwdError("Les deux nouveaux mots de passe ne correspondent pas.");
      return;
    }
    setPwdBusy(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: { currentPassword: current, newPassword: next },
      });
      setCurrent("");
      setNext("");
      setConfirm("");
      setPwdOk("Mot de passe modifié. Utilisez-le à votre prochaine connexion.");
    } catch (error) {
      setPwdError((error as Error).message);
    } finally {
      setPwdBusy(false);
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page-top">
        <div>
          <h1>Paramètres</h1>
          <p>Modifiez votre mot de passe et le numéro de contact de la boutique.</p>
        </div>
      </header>

      <form className="admin-card" onSubmit={saveContact}>
        <div className="admin-card-head">
          <h2>
            <Phone size={20} />
            Numéro de contact
          </h2>
        </div>
        <p className="admin-card-sub">
          Numéro WhatsApp affiché sur la boutique (bouton flottant et pied de page).
        </p>
        {contactError && (
          <p className="admin-alert" role="alert">
            {contactError}
          </p>
        )}
        {contactOk && (
          <p className="admin-success" role="status">
            <Check size={18} />
            {contactOk}
          </p>
        )}
        {!contact && !contactError ? (
          <div className="admin-loading" role="status">
            <span className="spinner" /> Chargement…
          </div>
        ) : (
          <>
            <label className="field">
              <span>Numéro de téléphone</span>
              <input
                type="tel"
                inputMode="numeric"
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                placeholder="0680801027"
                maxLength={20}
                disabled={contactBusy}
              />
            </label>
            <p className="field-help">
              Vous pouvez saisir le numéro marocain (06…) ou la forme
              internationale (212…). Laissez vide pour masquer le bouton WhatsApp.
            </p>
            <label className="field">
              <span>Message pré-rempli</span>
              <textarea
                rows={2}
                value={whatsMessage}
                onChange={(event) => setWhatsMessage(event.target.value)}
                maxLength={300}
                disabled={contactBusy}
              />
            </label>
            <div className="row-actions">
              <button type="submit" className="admin-button" disabled={contactBusy}>
                <Save size={18} />
                {contactBusy ? "Enregistrement…" : "Enregistrer le numéro"}
              </button>
            </div>
          </>
        )}
      </form>

      <form className="admin-card" onSubmit={savePassword}>
        <div className="admin-card-head">
          <h2>
            <Lock size={20} />
            Mot de passe
          </h2>
        </div>
        <p className="admin-card-sub">
          Changez le mot de passe de connexion à l’administration.
        </p>
        {pwdError && (
          <p className="admin-alert" role="alert">
            {pwdError}
          </p>
        )}
        {pwdOk && (
          <p className="admin-success" role="status">
            <Check size={18} />
            {pwdOk}
          </p>
        )}
        <label className="field">
          <span>Mot de passe actuel</span>
          <input
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
            disabled={pwdBusy}
          />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Nouveau mot de passe</span>
            <input
              type="password"
              autoComplete="new-password"
              value={next}
              onChange={(event) => setNext(event.target.value)}
              disabled={pwdBusy}
            />
          </label>
          <label className="field">
            <span>Confirmer le nouveau mot de passe</span>
            <input
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              disabled={pwdBusy}
            />
          </label>
        </div>
        <p className="field-help">Au moins 12 caractères.</p>
        <div className="row-actions">
          <button
            type="submit"
            className="admin-button"
            disabled={pwdBusy || !current || !next || !confirm}
          >
            <Save size={18} />
            {pwdBusy ? "Enregistrement…" : "Modifier le mot de passe"}
          </button>
        </div>
      </form>
    </div>
  );
}
