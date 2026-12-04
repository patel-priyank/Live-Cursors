import { useState } from 'react';

import { COLORS, USERNAME_MAX_LENGTH } from '../constants';

// Entry screen: collects a username and a cursor color, then hands both to App.
const Login = ({ onSubmit }) => {
  const [username, setUsername] = useState('');
  const [color, setColor] = useState(null);

  // Whitespace-only names don't count; the server applies the same rule.
  const trimmed = username.trim();
  const canSubmit = trimmed.length > 0 && color !== null;

  return (
    <main className="screen">
      <form
        className="card login"
        onSubmit={e => {
          e.preventDefault();
          if (canSubmit) onSubmit({ username: trimmed, color });
        }}
      >
        <header className="card-header">
          <h1>Hello!</h1>
          <p className="muted">Pick a name and a cursor color to join.</p>
        </header>

        <label className="field">
          <span className="field-label">Username</span>
          <input
            type="text"
            name="username"
            className="text-input"
            placeholder="John Doe"
            autoComplete="off"
            autoFocus
            maxLength={USERNAME_MAX_LENGTH}
            value={username}
            onChange={e => setUsername(e.target.value)}
          />
          <span className="field-hint">
            {username.length}/{USERNAME_MAX_LENGTH}
          </span>
        </label>

        {/*
          Custom color picker: a radio group of styled buttons instead of
          <input type="color">, so it looks identical in every browser.
        */}
        <div className="field">
          <span className="field-label" id="color-label">
            Cursor color
          </span>
          <div className="swatch-grid" role="radiogroup" aria-labelledby="color-label">
            {COLORS.map(({ name, value }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={color === value}
                aria-label={name}
                title={name}
                className="swatch-option"
                style={{ '--swatch': value }}
                onClick={() => setColor(value)}
              />
            ))}
          </div>
        </div>

        <button type="submit" className="primary-button" disabled={!canSubmit}>
          Join
        </button>
      </form>
    </main>
  );
};

export default Login;
