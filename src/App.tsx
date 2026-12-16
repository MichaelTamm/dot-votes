import React from 'react';
import {Admin, CustomRoutes, Resource} from 'react-admin';
import {BrowserRouter, Route} from 'react-router-dom';
import polyglotI18nProvider from 'ra-i18n-polyglot';
import {germanMessages} from './germanMessages';
import {authProvider} from './authProvider';
import {firestoreDataProvider} from './firestoreDataProvider.ts';
import {appTheme} from './theme';
import Home from './Home';
import PollList from './admin/PollList';
import {PollCreate} from './admin/PollCreate';
import {PollEdit} from './admin/PollEdit';
import VoteView from './voting/VoteView';
import ShowView from './admin/ShowView';
import LoginPage from './admin/LoginPage';
import {CustomLayout} from './admin/CustomLayout';

const i18nProvider = polyglotI18nProvider(() => germanMessages, 'de');

export default function App() {
  return (
    <BrowserRouter>
      <Admin 
        theme={appTheme} 
        dataProvider={firestoreDataProvider}
        authProvider={authProvider}
        i18nProvider={i18nProvider}
        loginPage={LoginPage}
        layout={CustomLayout}
        disableTelemetry
      >
        <CustomRoutes noLayout>
          {/* Public Landings, Voting views and Presenter screens */}
          <Route path="/" element={<Home />} />
          <Route path="/abstimmung/:code" element={<VoteView />} />
          <Route path="/present/:code" element={<ShowView />} />
        </CustomRoutes>
        
        {/* Aktuelle Abstimmungen (active + closed) */}
        <Resource
          name="aktuelle-abstimmungen"
          list={PollList}
          create={PollCreate} 
          edit={PollEdit}
          options={{ label: "Aktuelle Abstimmungen" }}
        />

        {/* Archivierte Abstimmungen */}
        <Resource
          name="archivierte-abstimmungen"
          list={PollList}
          edit={PollEdit}
          options={{ label: "Archivierte Abstimmungen" }}
        />
      </Admin>
    </BrowserRouter>
  );
}
