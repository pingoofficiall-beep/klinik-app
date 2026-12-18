import { createContext, useContext, useState } from "react";
import { api, session } from "../services/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(session.user());

  async function authenticate(path, body) {
    const data = await api(path, { method: "POST", body });
    session.save(data.token, data.user);
    setUser(data.user);
    return data.user;
  }

  const value = {
    user,
    login: (email, password) => authenticate("/auth/login", { email, password }),
    register: (form) => authenticate("/auth/register", form),
    // Dipakai setelah profil diubah: server mengirim token baru berisi nama terbaru
    applySession(token, nextUser) {
      session.save(token, nextUser);
      setUser(nextUser);
    },
    logout() {
      session.clear();
      setUser(null);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
