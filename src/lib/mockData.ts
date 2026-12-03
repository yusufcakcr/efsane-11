import { Player, Squad } from '../types';
import { computeRating } from './rating';
import { CAREER, SEASONS } from './ratingSources';

type RawPlayer = Omit<Player, 'overall_rating'>;
type RawSquad = Omit<Squad, 'players'> & { players: RawPlayer[] };

const rawSquads: RawSquad[] = [
  // GALATASARAY
  {
    id: 'squad_gs_2000',
    teamName: 'Galatasaray',
    year: '1999-2000',
    players: [
      { id: 'gs1_00', name: 'Taffarel', era: '98-01', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'gs2_00', name: 'Capone', era: '99-02', position: 'SĞB', image_url: '', jersey_number: 35, secondary_position: 'STP' },
      { id: 'gs3_00', name: 'Popescu', era: '97-01', position: 'STP', image_url: '', jersey_number: 4 },
      { id: 'gs4_00', name: 'B. Korkmaz', era: '87-05', position: 'STP', image_url: '', jersey_number: 3 },
      { id: 'gs5_00', name: 'H. Ünsal', era: '94-05', position: 'SLB', image_url: '', jersey_number: 33 },
      { id: 'gs6_00', name: 'Suat Kaya', era: '92-03', position: 'MO', image_url: '', jersey_number: 8 },
      { id: 'gs7_00', name: 'Hagi', era: '96-01', position: 'MO', image_url: '', jersey_number: 10 },
      { id: 'gs8_00', name: 'Hasan Şaş', era: '98-09', position: 'SLK', image_url: '', jersey_number: 23, secondary_position: 'MO' },
      { id: 'gs9_00', name: 'Okan Buruk', era: '91-01', position: 'SĞK', image_url: '', jersey_number: 7, secondary_position: 'MO' },
      { id: 'gs10_00', name: 'H**** Ş****', era: '92-00', position: 'SF', image_url: '', jersey_number: 9 },
      { id: 'gs11_00', name: 'Arif Erdem', era: '91-00', position: 'SF', image_url: '', jersey_number: 6, secondary_position: 'SĞK' },
    ]
  },
  {
    id: 'squad_gs_2013',
    teamName: 'Galatasaray',
    year: '2012-2013',
    players: [
      { id: 'gs1_13', personId: 'muslera', name: 'Muslera', era: '11-25', position: 'KL', image_url: '', jersey_number: 25 },
      { id: 'gs2_13', name: 'Eboué', era: '11-15', position: 'SĞB', image_url: '', jersey_number: 27 },
      { id: 'gs3_13', name: 'Nounkeu', era: '11-14', position: 'STP', image_url: '', jersey_number: 13 },
      { id: 'gs4_13', name: 'Semih Kaya', era: '11-19', position: 'STP', image_url: '', jersey_number: 26 },
      { id: 'gs5_13', name: 'Riera', era: '11-14', position: 'SLB', image_url: '', jersey_number: 11, secondary_position: 'SLK' },
      { id: 'gs6_13', name: 'Felipe Melo', era: '11-15', position: 'MO', image_url: '', jersey_number: 10 },
      { id: 'gs7_13', personId: 'selcuk-inan', name: 'Selçuk İnan', era: '11-20', position: 'MO', image_url: '', jersey_number: 8 },
      { id: 'gs8_13', name: 'Sneijder', era: '13-17', position: 'MO', image_url: '', jersey_number: 14, secondary_position: 'SLK' },
      { id: 'gs9_13', name: 'Amrabat', era: '12-14', position: 'SLK', image_url: '', jersey_number: 53, secondary_position: 'SĞK' },
      { id: 'gs10_13', name: 'Drogba', era: '13-14', position: 'SF', image_url: '', jersey_number: 12 },
      { id: 'gs11_13', personId: 'burak-yilmaz', name: 'Burak Yılmaz', era: '12-16', position: 'SF', image_url: '', jersey_number: 17 },
    ]
  },

  // FENERBAHÇE
  {
    id: 'squad_fb_2008',
    teamName: 'Fenerbahçe',
    year: '2007-2008',
    players: [
      { id: 'fb1_08', personId: 'volkan-demirel', name: 'Volkan D.', era: '02-19', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'fb2_08', personId: 'gokhan-gonul', name: 'Gökhan G.', era: '07-16', position: 'SĞB', image_url: '', jersey_number: 77 },
      { id: 'fb3_08', name: 'Lugano', era: '06-11', position: 'STP', image_url: '', jersey_number: 2 },
      { id: 'fb4_08', name: 'Edu Dracena', era: '06-09', position: 'STP', image_url: '', jersey_number: 36 },
      { id: 'fb5_08', name: 'R. Carlos', era: '07-10', position: 'SLB', image_url: '', jersey_number: 3, secondary_position: 'SLK' },
      { id: 'fb6_08', name: 'Aurelio', era: '03-08', position: 'MO', image_url: '', jersey_number: 15 },
      { id: 'fb7_08', name: 'Alex', era: '04-12', position: 'MO', image_url: '', jersey_number: 20, secondary_position: 'SF' },
      { id: 'fb8_08', name: 'Uğur Boral', era: '06-12', position: 'SLK', image_url: '', jersey_number: 25, secondary_position: 'SLB' },
      { id: 'fb9_08', name: 'Deivid', era: '06-10', position: 'SĞK', image_url: '', jersey_number: 99, secondary_position: 'SF' },
      { id: 'fb10_08', name: 'Kežman', era: '06-08', position: 'SF', image_url: '', jersey_number: 9 },
      { id: 'fb11_08', name: 'Semih Ş.', era: '99-14', position: 'SF', image_url: '', jersey_number: 23 },
    ]
  },
  {
    id: 'squad_fb_2014',
    teamName: 'Fenerbahçe',
    year: '2013-2014',
    players: [
      { id: 'fb1_14', personId: 'volkan-demirel', name: 'Volkan D.', era: '02-19', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'fb2_14', personId: 'gokhan-gonul', name: 'Gökhan G.', era: '07-16', position: 'SĞB', image_url: '', jersey_number: 77 },
      { id: 'fb3_14', name: 'Bruno Alves', era: '13-16', position: 'STP', image_url: '', jersey_number: 22 },
      { id: 'fb4_14', personId: 'egemen-korkmaz', name: 'Egemen K.', era: '12-15', position: 'STP', image_url: '', jersey_number: 2 },
      { id: 'fb5_14', name: 'Caner Erkin', era: '10-16', position: 'SLB', image_url: '', jersey_number: 88, secondary_position: 'SLK' },
      { id: 'fb6_14', name: 'Mehmet Topal', era: '12-20', position: 'MO', image_url: '', jersey_number: 5 },
      { id: 'fb7_14', name: 'Meireles', era: '12-16', position: 'MO', image_url: '', jersey_number: 14 },
      { id: 'fb8_14', name: 'Sow', era: '12-15', position: 'SLK', image_url: '', jersey_number: 7, secondary_position: 'SF' },
      { id: 'fb9_14', name: 'Kuyt', era: '12-15', position: 'SĞK', image_url: '', jersey_number: 11, secondary_position: 'MO' },
      { id: 'fb10_14', name: 'Emenike', era: '13-17', position: 'SF', image_url: '', jersey_number: 29, secondary_position: 'SĞK' },
      { id: 'fb11_14', name: 'Webo', era: '13-15', position: 'SF', image_url: '', jersey_number: 9 },
    ]
  },

  // BEŞİKTAŞ
  {
    id: 'squad_bjk_2003',
    teamName: 'Beşiktaş',
    year: '2002-2003',
    players: [
      { id: 'bjk1_03', name: 'Cordoba', era: '02-06', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'bjk2_03', name: 'Tayfur H.', era: '97-06', position: 'MO', image_url: '', jersey_number: 3, secondary_position: 'SĞB' },
      { id: 'bjk3_03', name: 'Zago', era: '02-04', position: 'STP', image_url: '', jersey_number: 30 },
      { id: 'bjk4_03', name: 'R. Guiaro', era: '01-05', position: 'STP', image_url: '', jersey_number: 5 },
      { id: 'bjk5_03', name: 'İbrahim Ü.', era: '00-11', position: 'SLB', image_url: '', jersey_number: 19 },
      { id: 'bjk6_03', name: 'Giunti', era: '03-04', position: 'MO', image_url: '', jersey_number: 20 },
      { id: 'bjk7_03', name: 'Sergen Y.', era: '02-06', position: 'MO', image_url: '', jersey_number: 10 },
      { id: 'bjk8_03', name: 'Tümer M.', era: '01-06', position: 'MO', image_url: '', jersey_number: 67, secondary_position: 'SLK' },
      { id: 'bjk9_03', name: 'Kaan Dobra', era: '02-05', position: 'SĞK', image_url: '', jersey_number: 17, secondary_position: 'SF' },
      { id: 'bjk10_03', name: 'İlhan Mansız', era: '01-04', position: 'SF', image_url: '', jersey_number: 26 },
      { id: 'bjk11_03', name: 'Pascal Nouma', era: '00-03', position: 'SF', image_url: '', jersey_number: 21 },
    ]
  },
  {
    id: 'squad_bjk_16',
    teamName: 'Beşiktaş',
    year: '2015-2016',
    players: [
      { id: 'bjk1_16', name: 'Tolga Z.', era: '13-19', position: 'KL', image_url: '', jersey_number: 29 },
      { id: 'bjk2_16', name: 'Andreas Beck', era: '15-17', position: 'SĞB', image_url: '', jersey_number: 32 },
      { id: 'bjk3_16', name: 'Marcelo', era: '16-17', position: 'STP', image_url: '', jersey_number: 30 },
      { id: 'bjk4_16', name: 'Rhodolfo', era: '15-17', position: 'STP', image_url: '', jersey_number: 44 },
      { id: 'bjk5_16', name: 'İsmail K.', era: '09-16', position: 'SLB', image_url: '', jersey_number: 3 },
      { id: 'bjk6_16', personId: 'atiba-hutchinson', name: 'Atiba H.', era: '13-23', position: 'MO', image_url: '', jersey_number: 13 },
      { id: 'bjk7_16', name: 'Oğuzhan Ö.', era: '12-22', position: 'MO', image_url: '', jersey_number: 15 },
      { id: 'bjk8_16', name: 'Sosa', era: '14-16', position: 'MO', image_url: '', jersey_number: 5 },
      { id: 'bjk9_16', name: 'Quaresma', era: '15-19', position: 'SĞK', image_url: '', jersey_number: 17, secondary_position: 'SLK' },
      { id: 'bjk10_16', name: 'Mario Gomez', era: '15-16', position: 'SF', image_url: '', jersey_number: 33 },
      { id: 'bjk11_16', name: 'Cenk Tosun', era: '14-18', position: 'SF', image_url: '', jersey_number: 23 },
    ]
  },

  // TRABZONSPOR
  {
    id: 'squad_ts_11',
    teamName: 'Trabzonspor',
    year: '2010-2011',
    players: [
      { id: 'ts1_11', name: 'Onur K.', era: '08-19', position: 'KL', image_url: '', jersey_number: 35 },
      { id: 'ts2_11', name: 'Serkan B.', era: '07-13', position: 'SĞB', image_url: '', jersey_number: 30, secondary_position: 'MO' },
      { id: 'ts3_11', personId: 'egemen-korkmaz', name: 'Egemen K.', era: '08-11', position: 'STP', image_url: '', jersey_number: 16 },
      { id: 'ts4_11', name: 'Giray Kaçar', era: '08-14', position: 'STP', image_url: '', jersey_number: 23 },
      { id: 'ts5_11', name: 'Hrvoje Čale', era: '08-11', position: 'SLB', image_url: '', jersey_number: 3 },
      { id: 'ts6_11', personId: 'selcuk-inan', name: 'Selçuk İnan', era: '08-11', position: 'MO', image_url: '', jersey_number: 8 },
      { id: 'ts7_11', name: 'Colman', era: '08-14', position: 'MO', image_url: '', jersey_number: 20 },
      { id: 'ts8_11', name: 'Jaja', era: '10-11', position: 'MO', image_url: '', jersey_number: 50, secondary_position: 'SF' },
      { id: 'ts9_11', name: 'Yattara', era: '03-11', position: 'SĞK', image_url: '', jersey_number: 61, secondary_position: 'SLK' },
      { id: 'ts10_11', personId: 'burak-yilmaz', name: 'Burak Yılmaz', era: '10-12', position: 'SF', image_url: '', jersey_number: 17, secondary_position: 'SĞK' },
      { id: 'ts11_11', name: 'Umut Bulut', era: '06-11', position: 'SF', image_url: '', jersey_number: 10 },
    ]
  },
  {
    id: 'squad_ts_22',
    teamName: 'Trabzonspor',
    year: '2021-2022',
    players: [
      { id: 'ts1_22', name: 'Uğurcan Ç.', era: '14-25', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'ts2_22', name: 'Bruno Peres', era: '21-23', position: 'SĞB', image_url: '', jersey_number: 33 },
      { id: 'ts3_22', name: 'Edgar Ié', era: '20-22', position: 'STP', image_url: '', jersey_number: 32 },
      { id: 'ts4_22', name: 'Vitor Hugo', era: '20-23', position: 'STP', image_url: '', jersey_number: 13 },
      { id: 'ts5_22', name: 'Puchacz', era: '22-22', position: 'SLB', image_url: '', jersey_number: 72 },
      { id: 'ts6_22', name: 'Hamšík', era: '21-23', position: 'MO', image_url: '', jersey_number: 17 },
      { id: 'ts7_22', name: 'Bakasetas', era: '21-24', position: 'MO', image_url: '', jersey_number: 11 },
      { id: 'ts8_22', name: 'Nwakaeme', era: '18-22', position: 'SLK', image_url: '', jersey_number: 9, secondary_position: 'SF' },
      { id: 'ts9_22', personId: 'edin-visca', name: 'Edin Višća', era: '22-Günümüz', position: 'SĞK', image_url: '', jersey_number: 18 },
      { id: 'ts10_22', name: 'Cornelius', era: '21-22', position: 'SF', image_url: '', jersey_number: 14 },
      { id: 'ts11_22', name: 'Djaniny', era: '20-23', position: 'SF', image_url: '', jersey_number: 21, secondary_position: 'SĞK' },
    ]
  },

  // BURSASPOR
  {
    id: 'squad_bs_10',
    teamName: 'Bursaspor',
    year: '2009-2010',
    players: [
      { id: 'bs1_10', name: 'Ivankov', era: '08-11', position: 'KL', image_url: '', jersey_number: 27 },
      { id: 'bs2_10', name: 'Ali Tandoğan', era: '09-11', position: 'SĞB', image_url: '', jersey_number: 21, secondary_position: 'SĞK' },
      { id: 'bs3_10', name: 'Ömer Erdoğan', era: '06-13', position: 'STP', image_url: '', jersey_number: 4 },
      { id: 'bs4_10', name: 'İbrahim Ö.', era: '08-13', position: 'STP', image_url: '', jersey_number: 38 },
      { id: 'bs5_10', name: 'Mustafa Keçeli', era: '08-11', position: 'SLB', image_url: '', jersey_number: 23 },
      { id: 'bs6_10', name: 'Ivan Ergić', era: '09-11', position: 'MO', image_url: '', jersey_number: 25 },
      { id: 'bs7_10', name: 'Batalla', era: '09-18', position: 'MO', image_url: '', jersey_number: 17 },
      { id: 'bs8_10', name: 'Ozan İpek', era: '09-15', position: 'SLK', image_url: '', jersey_number: 33 },
      { id: 'bs9_10', personId: 'volkan-sen', name: 'Volkan Şen', era: '07-11', position: 'SĞK', image_url: '', jersey_number: 10, secondary_position: 'SLK' },
      { id: 'bs10_10', name: 'Sercan Y.', era: '06-11', position: 'SF', image_url: '', jersey_number: 9, secondary_position: 'SĞK' },
      { id: 'bs11_10', name: 'Turgay B.', era: '09-13', position: 'SF', image_url: '', jersey_number: 22 },
    ]
  },
  {
    id: 'squad_bs_15',
    teamName: 'Bursaspor',
    year: '2014-2015',
    players: [
      { id: 'bs1_15', name: 'Harun Tekin', era: '10-18', position: 'KL', image_url: '', jersey_number: 12 },
      { id: 'bs2_15', name: 'Şener Ö.', era: '13-15', position: 'SĞB', image_url: '', jersey_number: 22 },
      { id: 'bs3_15', name: 'Serdar Aziz', era: '08-16', position: 'STP', image_url: '', jersey_number: 4 },
      { id: 'bs4_15', name: 'Civelli', era: '13-15', position: 'STP', image_url: '', jersey_number: 2 },
      { id: 'bs5_15', name: 'Aziz Behich', era: '13-18', position: 'SLB', image_url: '', jersey_number: 23 },
      { id: 'bs6_15', name: 'Ozan Tufan', era: '12-15', position: 'MO', image_url: '', jersey_number: 7, secondary_position: 'SĞB' },
      { id: 'bs7_15', name: 'Belluschi', era: '12-15', position: 'MO', image_url: '', jersey_number: 5 },
      { id: 'bs8_15', name: 'Josué', era: '14-16', position: 'MO', image_url: '', jersey_number: 30 },
      { id: 'bs9_15', personId: 'volkan-sen', name: 'Volkan Şen', era: '14-15', position: 'SĞK', image_url: '', jersey_number: 16, secondary_position: 'SLK' },
      { id: 'bs10_15', name: 'Bakambu', era: '14-15', position: 'SF', image_url: '', jersey_number: 94, secondary_position: 'SLK' },
      { id: 'bs11_15', name: 'Fernandão', era: '14-15', position: 'SF', image_url: '', jersey_number: 9 },
    ]
  },

  // BAŞAKŞEHİR
  {
    id: 'squad_ibfk_20',
    teamName: 'Başakşehir',
    year: '2019-2020',
    players: [
      { id: 'ibfk1_20', name: 'Mert Günok', era: '17-21', position: 'KL', image_url: '', jersey_number: 34 },
      { id: 'ibfk2_20', name: 'Caiçara', era: '17-22', position: 'SĞB', image_url: '', jersey_number: 80 },
      { id: 'ibfk3_20', name: 'Škrtel', era: '19-21', position: 'STP', image_url: '', jersey_number: 37 },
      { id: 'ibfk4_20', name: 'Epureanu', era: '14-23', position: 'STP', image_url: '', jersey_number: 6 },
      { id: 'ibfk5_20', name: 'Clichy', era: '17-20', position: 'SLB', image_url: '', jersey_number: 3 },
      { id: 'ibfk6_20', name: 'Mahmut T.', era: '06-24', position: 'MO', image_url: '', jersey_number: 21 },
      { id: 'ibfk7_20', name: 'İrfan Can', era: '17-21', position: 'MO', image_url: '', jersey_number: 17 },
      { id: 'ibfk8_20', name: 'Aleksić', era: '19-24', position: 'MO', image_url: '', jersey_number: 91 },
      { id: 'ibfk9_20', name: 'Elia', era: '17-20', position: 'SLK', image_url: '', jersey_number: 11 },
      { id: 'ibfk10_20', name: 'Demba Ba', era: '19-21', position: 'SF', image_url: '', jersey_number: 19 },
      { id: 'ibfk11_20', personId: 'edin-visca', name: 'Edin Višća', era: '11-22', position: 'SĞK', image_url: '', jersey_number: 7 },
    ]
  },

  // GALATASARAY (Rekor)
  {
    id: 'squad_gs_24',
    teamName: 'Galatasaray',
    year: '2023-2024',
    players: [
      { id: 'gs1_24', personId: 'muslera', name: 'Muslera', era: '11-25', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'gs2_24', name: 'Sacha Boey', era: '21-24', position: 'SĞB', image_url: '', jersey_number: 93 },
      { id: 'gs3_24', name: 'D. Sánchez', era: '23-Günümüz', position: 'STP', image_url: '', jersey_number: 6 },
      { id: 'gs4_24', name: 'Abdülkerim', era: '22-Günümüz', position: 'STP', image_url: '', jersey_number: 42 },
      { id: 'gs5_24', name: 'Köhn', era: '22-24', position: 'SLB', image_url: '', jersey_number: 17 },
      { id: 'gs6_24', name: 'Torreira', era: '22-Günümüz', position: 'MO', image_url: '', jersey_number: 34 },
      { id: 'gs7_24', name: 'K. Demirbay', era: '23-Günümüz', position: 'MO', image_url: '', jersey_number: 8 },
      { id: 'gs8_24', name: 'Mertens', era: '22-25', position: 'MO', image_url: '', jersey_number: 10, secondary_position: 'SF' },
      { id: 'gs9_24', name: 'K. Aktürkoğlu', era: '20-24', position: 'SLK', image_url: '', jersey_number: 7, secondary_position: 'SĞK' },
      { id: 'gs10_24', name: 'Icardi', era: '22-Günümüz', position: 'SF', image_url: '', jersey_number: 9 },
      { id: 'gs11_24', name: 'Barış Alper', era: '21-Günümüz', position: 'SĞK', image_url: '', jersey_number: 53, secondary_position: 'SLK' },
    ]
  },

  // FENERBAHÇE (2001)
  {
    id: 'squad_fb_01',
    teamName: 'Fenerbahçe',
    year: '2000-2001',
    players: [
      { id: 'fb1_01', name: 'Rüştü Reçber', era: '94-03', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'fb2_01', name: 'Mustafa D.', era: '96-03', position: 'STP', image_url: '', jersey_number: 4 },
      { id: 'fb3_01', name: 'Uche', era: '93-02', position: 'STP', image_url: '', jersey_number: 5 },
      { id: 'fb4_01', name: 'Mirković', era: '00-03', position: 'SĞB', image_url: '', jersey_number: 6, secondary_position: 'STP' },
      { id: 'fb5_01', personId: 'abdullah-ercan', name: 'Abdullah E.', era: '99-03', position: 'SLB', image_url: '', jersey_number: 18 },
      { id: 'fb6_01', personId: 'ogun-temizkanoglu', name: 'Ogün T.', era: '99-03', position: 'MO', image_url: '', jersey_number: 3 },
      { id: 'fb7_01', name: 'Yusuf Şimşek', era: '00-04', position: 'MO', image_url: '', jersey_number: 20 },
      { id: 'fb8_01', name: 'Revivo', era: '00-02', position: 'MO', image_url: '', jersey_number: 10, secondary_position: 'SF' },
      { id: 'fb9_01', name: 'Rapaić', era: '00-02', position: 'SLK', image_url: '', jersey_number: 8, secondary_position: 'MO' },
      { id: 'fb10_01', name: 'K. Andersson', era: '00-02', position: 'SF', image_url: '', jersey_number: 19 },
      { id: 'fb11_01', name: 'Baljić', era: '98-01', position: 'SĞK', image_url: '', jersey_number: 11, secondary_position: 'SLK' },
    ]
  },

  // BEŞİKTAŞ (2021)
  {
    id: 'squad_bjk_21',
    teamName: 'Beşiktaş',
    year: '2020-2021',
    players: [
      { id: 'bjk1_21', name: 'Ersin D.', era: '19-Günümüz', position: 'KL', image_url: '', jersey_number: 30 },
      { id: 'bjk2_21', name: 'Rosier', era: '20-24', position: 'SĞB', image_url: '', jersey_number: 2 },
      { id: 'bjk3_21', name: 'Vida', era: '18-22', position: 'STP', image_url: '', jersey_number: 24 },
      { id: 'bjk4_21', name: 'Welinton', era: '20-23', position: 'STP', image_url: '', jersey_number: 23 },
      { id: 'bjk5_21', name: 'Rıdvan Y.', era: '19-22', position: 'SLB', image_url: '', jersey_number: 33 },
      { id: 'bjk6_21', name: 'Josef', era: '20-23', position: 'MO', image_url: '', jersey_number: 5 },
      { id: 'bjk7_21', personId: 'atiba-hutchinson', name: 'Atiba H.', era: '13-23', position: 'MO', image_url: '', jersey_number: 13 },
      { id: 'bjk8_21', name: 'Mensah', era: '20-21', position: 'MO', image_url: '', jersey_number: 43 },
      { id: 'bjk9_21', name: 'Larin', era: '18-22', position: 'SLK', image_url: '', jersey_number: 17, secondary_position: 'SF' },
      { id: 'bjk10_21', name: 'Aboubakar', era: '20-21', position: 'SF', image_url: '', jersey_number: 14 },
      { id: 'bjk11_21', name: 'Ghezzal', era: '20-24', position: 'SĞK', image_url: '', jersey_number: 18, secondary_position: 'MO' },
    ]
  },
  // 1999 ÖNCESİ KLASİKLER
  {
    id: 'squad_gs_1989',
    teamName: 'Galatasaray',
    year: '1988-1989',
    players: [
      { id: 'gs1_89', name: 'Simović', era: '84-90', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'gs2_89', name: 'İ. Demiriz', era: '84-93', position: 'SĞB', image_url: '', jersey_number: 2, secondary_position: 'STP' },
      { id: 'gs3_89', name: 'S. Yuvakuran', era: '84-90', position: 'SLB', image_url: '', jersey_number: 3, secondary_position: 'STP' },
      { id: 'gs4_89', name: 'Cüneyt Tanman', era: '76-91', position: 'STP', image_url: '', jersey_number: 4, secondary_position: 'MO' },
      { id: 'gs5_89', name: 'Erhan Önal', era: '85-92', position: 'STP', image_url: '', jersey_number: 5, secondary_position: 'MO' },
      { id: 'gs6_89', name: 'Savaş Koç', era: '86-90', position: 'MO', image_url: '', jersey_number: 6, secondary_position: 'SĞK' },
      { id: 'gs7_89', name: 'A. Kocabıyık', era: '85-89', position: 'SĞK', image_url: '', jersey_number: 7, secondary_position: 'MO' },
      { id: 'gs8_89', name: 'U. Tütüneker', era: '86-96', position: 'MO', image_url: '', jersey_number: 8 },
      { id: 'gs9_89', name: 'Tanju Çolak', era: '87-91', position: 'SF', image_url: '', jersey_number: 9 },
      { id: 'gs10_89', name: 'Prekazi', era: '85-92', position: 'SLK', image_url: '', jersey_number: 10, secondary_position: 'MO' },
      { id: 'gs11_89', name: 'Kovačević', era: '86-89', position: 'SF', image_url: '', jersey_number: 11 },
    ]
  },
  {
    id: 'squad_fb_1989',
    teamName: 'Fenerbahçe',
    year: '1988-1989',
    players: [
      { id: 'fb1_89', name: 'Schumacher', era: '88-91', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'fb2_89', name: 'İsmail Kartal', era: '83-93', position: 'SĞB', image_url: '', jersey_number: 2, secondary_position: 'SLB' },
      { id: 'fb3_89', name: 'Ş. Ustaömer', era: '88-93', position: 'SLB', image_url: '', jersey_number: 3 },
      { id: 'fb4_89', name: 'M. Yetkiner', era: '79-95', position: 'STP', image_url: '', jersey_number: 4, secondary_position: 'SĞB' },
      { id: 'fb5_89', name: 'N. Tosuncuk', era: '87-90', position: 'STP', image_url: '', jersey_number: 5 },
      { id: 'fb6_89', name: 'T. Sofuoğlu', era: '88-93', position: 'MO', image_url: '', jersey_number: 6, secondary_position: 'STP' },
      { id: 'fb7_89', name: 'Hakan Tecimer', era: '88-95', position: 'SĞK', image_url: '', jersey_number: 7, secondary_position: 'SF' },
      { id: 'fb8_89', name: 'Oğuz Çetin', era: '88-96', position: 'MO', image_url: '', jersey_number: 8 },
      { id: 'fb9_89', name: 'Aykut Kocaman', era: '88-96', position: 'SF', image_url: '', jersey_number: 9, secondary_position: 'SLK' },
      { id: 'fb10_89', name: 'Rıdvan Dilmen', era: '87-95', position: 'MO', image_url: '', jersey_number: 10, secondary_position: 'SĞK' },
      { id: 'fb11_89', name: 'Hasan Vezir', era: '88-89', position: 'SF', image_url: '', jersey_number: 11, secondary_position: 'SLK' },
    ]
  },
  {
    id: 'squad_bjk_1992',
    teamName: 'Beşiktaş',
    year: '1991-1992',
    players: [
      { id: 'bjk1_92', name: 'Bako', era: '91-93', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'bjk2_92', name: 'Recep Çetin', era: '88-98', position: 'SĞB', image_url: '', jersey_number: 2, secondary_position: 'STP' },
      { id: 'bjk3_92', name: 'Kadir Akbulut', era: '80-94', position: 'SLB', image_url: '', jersey_number: 3, secondary_position: 'STP' },
      { id: 'bjk4_92', name: 'Ulvi G.', era: '79-94', position: 'STP', image_url: '', jersey_number: 4, secondary_position: 'SĞB' },
      { id: 'bjk5_92', name: 'Gökhan Keskin', era: '84-96', position: 'STP', image_url: '', jersey_number: 5, secondary_position: 'MO' },
      { id: 'bjk6_92', name: 'Rıza Çalımbay', era: '80-96', position: 'MO', image_url: '', jersey_number: 6, secondary_position: 'SĞK' },
      { id: 'bjk7_92', name: 'Metin Tekin', era: '82-97', position: 'SĞK', image_url: '', jersey_number: 7, secondary_position: 'SF' },
      { id: 'bjk8_92', name: 'Zejer', era: '91-92', position: 'SLK', image_url: '', jersey_number: 8, secondary_position: 'MO' },
      { id: 'bjk9_92', name: 'Feyyaz Uçar', era: '82-94', position: 'SF', image_url: '', jersey_number: 9 },
      { id: 'bjk10_92', name: 'M. Özdilek', era: '88-01', position: 'MO', image_url: '', jersey_number: 10 },
      { id: 'bjk11_92', name: 'Ali Gültiken', era: '84-95', position: 'SF', image_url: '', jersey_number: 11, secondary_position: 'MO' },
    ]
  },
  {
    id: 'squad_ts_1996',
    teamName: 'Trabzonspor',
    year: '1995-1996',
    players: [
      { id: 'ts1_96', name: 'Metin Mert', era: '95-98', position: 'KL', image_url: '', jersey_number: 1 },
      { id: 'ts2_96', name: 'Lemi Çelik', era: '83-97', position: 'MO', image_url: '', jersey_number: 2, secondary_position: 'SĞB' },
      { id: 'ts3_96', personId: 'abdullah-ercan', name: 'Abdullah E.', era: '90-99', position: 'SLK', image_url: '', jersey_number: 3, secondary_position: 'SLB' },
      { id: 'ts4_96', name: 'Cengiz Atila', era: '93-97', position: 'STP', image_url: '', jersey_number: 4 },
      { id: 'ts5_96', personId: 'ogun-temizkanoglu', name: 'Ogün T.', era: '89-99', position: 'STP', image_url: '', jersey_number: 5, secondary_position: 'MO' },
      { id: 'ts6_96', name: 'Osman Özköylü', era: '93-02', position: 'STP', image_url: '', jersey_number: 6 },
      { id: 'ts7_96', name: 'H. Mandıralı', era: '85-02', position: 'SF', image_url: '', jersey_number: 7, secondary_position: 'SĞK' },
      { id: 'ts8_96', name: 'T. Kafkas', era: '93-98', position: 'MO', image_url: '', jersey_number: 8, secondary_position: 'STP' },
      { id: 'ts9_96', name: 'Arveladze', era: '93-97', position: 'SF', image_url: '', jersey_number: 9 },
      { id: 'ts10_96', name: 'Ünal Karaman', era: '90-99', position: 'MO', image_url: '', jersey_number: 10 },
      { id: 'ts11_96', name: 'O. Çıkırıkçı', era: '89-01', position: 'SLK', image_url: '', jersey_number: 11, secondary_position: 'SF' },
    ]
  }
];

/** Ratings are not typed in by hand: each comes from the player's career and that season (see rating.ts). */
const withRating = (squadId: string, player: RawPlayer): Player => {
  const season = SEASONS[squadId]?.players[player.id];
  const career = season && CAREER[season.tm];
  if (!season || !career) throw new Error(`Reyting kaynağı eksik: ${squadId} / ${player.id}`);
  return { ...player, overall_rating: computeRating(career, season, SEASONS[squadId].teamGames, player.position) };
};

export const mockSquads: Squad[] = rawSquads.map((squad) => ({
  ...squad,
  players: squad.players.map((player) => withRating(squad.id, player)),
}));

/** One real person can appear in several squads (Muslera in 2012-13 and 2023-24); records share a personId then. */
export const personKeyOf = (player: Pick<Player, 'id' | 'personId'>): string => player.personId ?? player.id;

/** True when the same person already stands on the pitch, so one legend cannot fill two slots via two seasons. */
export const isPersonOnPitch = (selected: readonly (Player | null)[], player: Player): boolean => {
  const key = personKeyOf(player);
  return selected.some((other) => other !== null && personKeyOf(other) === key);
};

/** Display name for a player id. Hand-written text elsewhere (opponent scorers) reads names from here so masking stays in one place. */
export const playerNameById = (id: string): string =>
  mockSquads.flatMap((squad) => squad.players).find((player) => player.id === id)?.name ?? '';
