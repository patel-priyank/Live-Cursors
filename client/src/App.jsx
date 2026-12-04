import { useState } from 'react';

import Home from './pages/Home';
import Login from './pages/Login';

/**
 * Shows the login form until the user has picked a name and color.
 * Nothing is persisted, so a refresh returns to the form.
 */
const App = () => {
  const [user, setUser] = useState(null);

  return user ? <Home username={user.username} color={user.color} /> : <Login onSubmit={setUser} />;
};

export default App;
