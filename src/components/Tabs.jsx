import { createContext, useContext, useState } from 'react';

// Compound component (F10): Tabs, Tabs.Button and Tabs.Panel share state
const TabsContext = createContext(null);

export default function Tabs({ initial, children }) {
  const [active, setActive] = useState(initial);
  return <TabsContext.Provider value={{ active, setActive }}>{children}</TabsContext.Provider>;
}
Tabs.Button = function TabButton({ id, children }) {
  const { active, setActive } = useContext(TabsContext);
  return <button aria-pressed={active === id} onClick={() => setActive(id)}>{children}</button>;
};
Tabs.Panel = function TabPanel({ id, children }) {
  return useContext(TabsContext).active === id ? <section>{children}</section> : null;
};
