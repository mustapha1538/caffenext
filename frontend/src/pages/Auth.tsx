import { useState, type FormEvent } from "react";
import { Link, useNavigate, useLocation, Navigate } from "react-router-dom";
import { ArrowUpRight, Eye, EyeOff, LockKeyhole, Coffee } from "lucide-react";
import { useAuth } from "../context/auth";
export function Auth({ mode }: { mode: "login" | "register" }) {
  const registering = mode === "register";
  const { user, signIn, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user)
    return (
      <Navigate to={user.role === "admin" ? "/admin" : "/account"} replace />
    );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (new TextEncoder().encode(password).length > 72) {
      setError("Please use a password of at most 72 UTF-8 bytes.");
      return;
    }
    if (registering && password !== form.get("confirmation")) {
      setError("Your passwords don’t match. Please try again.");
      return;
    }
    setBusy(true);
    try {
      const email = String(form.get("email"));
      const signedIn = registering
        ? await register(String(form.get("name")), email, password)
        : await signIn(email, password);
      const from = location.state?.from;
      navigate(
        from === "/account" || from === "/admin"
          ? from
          : signedIn.role === "admin"
            ? "/admin"
            : "/account",
        { replace: true },
      );
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="auth-page wrap">
      <div className="auth-intro">
        <span className="eyebrow">YOUR COFFEE CORNER</span>
        <h1>
          {registering ? (
            <>
              A new ritual
              <br />
              starts <em>here.</em>
            </>
          ) : (
            <>
              Good to have
              <br />
              you <em>back.</em>
            </>
          )}
        </h1>
        <p>
          {registering
            ? "Create your CAFFENEXT account and make yourself at home."
            : "Sign in to your CAFFENEXT account. Your next great cup is just around the corner."}
        </p>
        <div className="auth-art" aria-hidden="true">
          <Coffee size={112} strokeWidth={0.8} />
          <span>Make every cup yours.</span>
        </div>
      </div>
      <div className="auth-form-card">
        <span className="form-kicker">
          <LockKeyhole size={15} /> YOUR ACCOUNT, YOUR RITUAL
        </span>
        <h2>{registering ? "Create an account" : "Sign in"}</h2>
        <p>
          {registering ? "Already part of the club?" : "New around here?"}{" "}
          <Link to={registering ? "/login" : "/register"}>
            {registering ? "Sign in" : "Create an account"}{" "}
            <ArrowUpRight size={13} />
          </Link>
        </p>
        <form
          onSubmit={submit}
          aria-label={registering ? "Create account" : "Sign in"}
        >
          {registering && (
            <label>
              Full name
              <input
                name="name"
                autoComplete="name"
                required
                maxLength={100}
                placeholder="Your name"
                disabled={busy}
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="you@example.com"
              disabled={busy}
            />
          </label>
          <label>
            Password
            <span className="password-field">
              <input
                name="password"
                type={visible ? "text" : "password"}
                autoComplete={registering ? "new-password" : "current-password"}
                required
                minLength={12}
                aria-describedby="password-hint"
                disabled={busy}
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          <small id="password-hint" className="input-hint">
            At least 12 characters. Use your website password.
          </small>
          {registering && (
            <label>
              Confirm password
              <input
                name="confirmation"
                type={visible ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={12}
                disabled={busy}
              />
            </label>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="button button-brown submit-button"
            type="submit"
            disabled={busy}
          >
            {busy ? (
              <>
                <span className="spinner" /> Please wait…
              </>
            ) : (
              <>
                {registering ? "Create my account" : "Sign in"}
                <ArrowUpRight size={18} />
              </>
            )}
          </button>
        </form>
        <div className="form-note">
          <LockKeyhole size={14} />
          <span>
            Your password stays private. We never ask you to share it in chat.
          </span>
        </div>
      </div>
    </section>
  );
}
