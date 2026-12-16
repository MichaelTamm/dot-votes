import React from 'react';
import { Menu } from 'react-admin';
import { PlayCircle, Archive } from 'lucide-react';

export const CustomMenu = () => (
  <Menu sx={{ width: 260, minWidth: 260 }}>
    <Menu.Item
      to="/aktuelle-abstimmungen"
      primaryText="Aktuelle Abstimmungen"
      leftIcon={<PlayCircle size={18} />}
    />
    <Menu.Item
      to="/archivierte-abstimmungen"
      primaryText="Archivierte Abstimmungen"
      leftIcon={<Archive size={18} />}
    />
  </Menu>
);
