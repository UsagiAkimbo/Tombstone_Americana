# Buildings that need an interior

Made by `node tools/interiors-doc.js .` from shared/indoors.js (0.72.1). Townsfolk who stood in the street in front of a building now stand just inside it, behind the front wall and facing the door. Their name plates and quest marks still show over the door, and talking, shops and quests work from the street. Each building below is flagged with the room it needs (`needsInterior` and `interior` on the building, and `W.INTERIOR_NEEDS`). No rooms are built yet.

Street people (newsboys, organ grinders, the watch, sentries), the street's ambient characters and holiday hosts stay outside. So does anyone whose own trade belongs in a different building: they are listed at the end, waiting for a building of their own.

**316 buildings need an interior, in 31 maps; 364 people moved inside.**

| Room needed | Buildings |
|---|---|
| Inn | 38 |
| General store | 30 |
| Smithy | 29 |
| Station | 29 |
| Home | 28 |
| Church | 23 |
| Office | 19 |
| Works | 19 |
| Post and assay office | 14 |
| Bank | 12 |
| Government hall | 12 |
| Stable | 11 |
| Trade hall | 10 |
| Trading post | 10 |
| Landing office | 7 |
| Eatery | 4 |
| Saloon | 4 |
| Sheriff's office | 4 |
| Doctor's office | 3 |
| School or library | 3 |
| Fort | 2 |
| Newspaper office | 2 |
| Workshop | 2 |
| Gunsmith | 1 |

## Sundown Reach

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Sheriff | sheriff | Sheriff's office (already has rooms) | Sheriff Ada Holloway (Sheriff of Saltlick) |
| unnamed church at -35, 126 | church | Church (already has rooms) | Sister Prudence Gale (Lamplighter Trainer) |
| Saltlick Savings & Trust | bank | Bank (already has rooms) | Kit Lasko (Drifter Trainer) |

## Phoenix

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Territorial Capitol | capitol | Government hall | Captain Silas Byrd (Mentor of Every Calling); Governor Thaddeus Marrow (Arizona Territory); Professor Amelia Vasquez (Territorial Archive) |
| Territorial Bank of Phoenix | bank | Bank | Horace Gilder (Territorial Bank of Phoenix) |
| Phoenix Trading Post | store | Trading post | Wilhelmina Hart (Phoenix Trading Post) |
| Post Office | office | Post and assay office | Obadiah Finch (Postmaster) |
| Copper Star Hotel | hotel | Inn | Rosa Delgado (Copper Star Hotel) |
| Phoenix Union Station | station | Station | Joaquín Reyes (Stationmaster) |

## Hudson Valley

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Kaaterskill Livery | stable | Stable | Sergeant Hal Bogardus (Mentor of Every Calling); Jacob Hoes (Livery) |
| Van Allen Dry Goods | store | General store | Hendrick Van Allen (Dry Goods) |
| Albany Union Depot | depot | Station | Silas Vedder (Stationmaster) |
| Post Office | office | Post and assay office | Agnes Pruyn (Postmistress) |
| The Half Moon Inn | inn | Inn | Greta Schermerhorn (The Half Moon Inn) |
| Brinckerhoff House | dutch | Home | Pieter Brinckerhoff (Farmer) |
| Landing Forge | smithy | Smithy | Willem Dekker (Smith, teaches Smithing) |
| Trades Hall | dutch | Trade hall | Anneke Hasbrouck (Tanner, teaches Leatherworking); Josephine Leroux (Seamstress, teaches Tailoring) |
| unnamed dutch at -14, 8 | dutch | Workshop | Old Mother Blauvelt (Herb Woman, teaches Tonic Brewing) |
| Old Dutch Church | dutchchurch | Church | Dominie Abraham Van Tassel (Old Dutch Church) |
| Van Tassel Farm | dutch | Home | Katrina Van Brunt (Van Tassel Farm) |
| Van Ripper House | frame | Home | Hans Van Ripper (Farmer) |
| Tarrytown Station | depot | Station | Abel Lent (Stationmaster, Tarrytown) |

## New York City

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Gotham Savings Bank | bank | Bank | Josiah Cartwright (Gotham Savings Bank) |
| Merchants' Exchange | exchange | Trading post | Cornelia Stuyvesant (Merchants' Exchange) |
| Post Office | office | Post and assay office | Theodore Bennet (Postmaster) |
| The Astor House | hotel | Inn | Lucinda Fairweather (The Astor House) |
| Grand Central Depot | grandcentral | Station | Cyrus Hale (Grand Central Depot) |
| Police Headquarters | office | Sheriff's office | Inspector Liam Kearney (Police Headquarters) |
| Castle Garden | castle | Fort | Otto Brandt (Castle Garden Clerk) |
| Mechanics' Institute | hall | Trade hall | Cornelius Van Wyck (Ironmonger, teaches Smithing); Moses Feldman (Leather Goods, teaches Leatherworking); Madame Celeste Arnaud (Couturière, teaches Tailoring); Dr. Ignatius Pell (Apothecary, teaches Tonic Brewing) |
| Union Livery | stable | Stable | Dutch Sam Visser (Livery) |

## Bayou Teche

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| St. Martin de Tours | cathedral1 | Church | Père Antoine Leblanc (St. Martin de Tours) |
| Champagne's General Store | creole | General store | Mme. Céleste Champagne (General Store) |
| Fishing Camp | cottage | Home | Ti-Paul Arceneaux (Fisherman); Deputy Ursin Comeaux (St. Martin Parish) |
| St. Martinville Depot | depot | Station | Octave Guidry (Stationmaster) |
| Post Office | cottage | Post and assay office | Aurélie Broussard (Postmistress) |
| Café Hébert | cafe | Eatery | Mère Hébert (Café Hébert) |
| Teche Forge | smithy | Smithy | Hippolyte Melançon (Smith, teaches Smithing) |
| Trades Hall | creole | Trade hall | Delphine Robichaux (Tanner, teaches Leatherworking); Marguerite Landry (Seamstress, teaches Tailoring) |
| Breaux Livery | stable | Stable | Jean-Baptiste Hulin (Livery) |
| Tante Odile's House | raised | Home | Tante Odile Latiolais (Traiteuse) |
| Levee Office | raised | Office | Captain Narcisse Bergeron (Levee Board) |

## New Orleans

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| The Cabildo | cabildo | Government hall | Mayor Aristide Boisclair (City of New Orleans) |
| Citizens' Bank | bank | Bank | Mr. Solomon Delacroix (Citizens' Bank) |
| Merchants' Exchange | exchange | Trading post | Mme. Isabeau Marchand (Merchants' Exchange) |
| Hotel St. Louis | creolebig | Inn | Madame Rosalie Duplantier (Hotel St. Louis) |
| Post Office | creolebig | Post and assay office | Hercule Daigle (Postmaster) |
| Union Depot | depot | Station | Gustave Roussel (Union Depot); Ezra Penhallow (Lapidary Trainer) |
| Pontalba Workshops | trades | Trade hall | Théophile Ironside (Ironworker, teaches Smithing); Cyprien Boudreaux (Saddler, teaches Leatherworking); Mlle. Héloïse Dufresne (Modiste, teaches Tailoring); Dr. Marcel Peychaud (Apothecary, teaches Tonic Brewing) |

## Illinois Prairie

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| LaSalle County Courthouse | courthouse | Government hall | Doc Ambrose Pettibone (Mentor of Every Calling) |
| The Canal Saloon | saloon | Saloon | Big Jim Coyle (The Canal Saloon) |
| Pruett's General Store | store | General store | Hattie Pruett (General Store) |
| Haskell House | frame | Home | Widow Abigail Haskell (Haskell House) |
| Post Office | frame | Post and assay office | Olive Strawn (Postmistress) |
| Sheriff's Office | frame | Sheriff's office | Sheriff Calvin Doolittle (LaSalle County) |
| Starved Rock Hotel | hotel | Inn | Mother Agnes Flood (Starved Rock Hotel) |
| Canal Forge | smithy | Smithy | Gunnar Lindqvist (Smith, teaches Smithing) |
| Trades Hall | store | Trade hall | Ruth Ellery (Tanner, teaches Leatherworking); Minna Strauss (Seamstress, teaches Tailoring); Doc Silas Merritt (Druggist, teaches Tonic Brewing) |
| Utica Livery | stable | Stable | Amos Pickett (Livery) |
| Rourke's Boarding House | saloon | Inn | Mother Katie Rourke (Rourke's Boarding House) |
| St. Mary's | church | Church | Father Tobias Shea (Prison Chaplain) |
| Joliet Depot | depot | Station | Horace Pettit (Stationmaster) |

## Chicago

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| First National Bank | bank | Bank | Mr. Lyman Thorne (First National Bank) |
| Board of Trade | exchange | Trading post | Mr. Barnabas Kett (Board of Trade) |
| Palmer House | hotel | Inn | Mrs. Honoria Bell (Palmer House) |
| Custom House and Post Office | cityhall | Post and assay office | Augustus Brandt (Postmaster) |
| Union Stock Yards | shed | Stable | Otto Kranz (Union Stock Yards) |
| Mechanics' Hall | castiron | Trade hall | Henrik Dahl (Ironworker, teaches Smithing); Josef Novak (Harness Maker, teaches Leatherworking); Mrs. Bridget Flynn (Dressmaker, teaches Tailoring); Dr. Felix Amsel (Chemist, teaches Tonic Brewing) |
| Lake Street Livery | stable | Stable | Patrick Doyle (Livery) |
| Great Central Depot | depot | Station | Madame Celestine Roux (Charmwork Trainer); Isaac Lowe (Lapidary Trainer) |

## Minnesota Frontier

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Camp Office | cabin | Office | Brother Matthias (Mentor of Every Calling) |
| Land Office | frame | Office | Nils Bergstrom (Land Office); Agnes Wold (Postmistress) |
| Lindgren Mercantile | store | General store | Ingrid Lindgren (Lindgren Mercantile) |
| Halvorsen Claim | cabin | Home | Kari Halvorsen (Halvorsen Claim) |
| St. Mary's | church | Church | Pastor Lars Ekberg (St. Mary's) |
| Jackson Hotel | hotel | Inn | Brita Olson (Jackson Hotel) |
| Anoka Sawmill | sawmill | Works | Halvor Strand (Anoka Sawmill) |
| Anoka Depot | depot | Station | Olaf Lunde (Stationmaster) |
| Rum River Forge | smithy | Smithy | Johan Ekdahl (Smith, teaches Smithing) |
| Trades Hall | store | Trade hall | Signe Nyberg (Tanner, teaches Leatherworking); Greta Lindahl (Seamstress, teaches Tailoring); Doc Erling Moe (Druggist, teaches Tonic Brewing) |
| Anoka Livery | stable | Stable | Peder Holm (Livery) |
| Bunkhouse | cabin | Home | Hans Torvald (Camp Push, Camp Seven) |
| Cook Shack | cabin | Eatery | Gudrun the Cookee (Cook Shack) |

## Minneapolis

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| First National Bank | bank | Bank | Mr. Anders Fjeld (First National Bank) |
| Chamber of Commerce | exchange | Trading post | Mr. Cyrus Whitcomb (Chamber of Commerce) |
| Nicollet House | hotel | Inn | Mrs. Astrid Nygaard (Nicollet House) |
| Union Depot | depot | Station | Bjorn Halvorsen (Union Depot); Wendell Stroud (Menagerie) |
| Washburn A Mill | mill | Works | Mr. Thaddeus Pell (Washburn A Mill) |
| Westminster Church | church | Church | Father Anselm Becker (Westminster Church) |
| Mechanics' Hall | castiron | Trade hall | Erik Solberg (Millwright, teaches Smithing); Karl Weber (Harness Maker, teaches Leatherworking); Mrs. Hanna Lind (Dressmaker, teaches Tailoring); Dr. Oskar Lund (Chemist, teaches Tonic Brewing) |
| Hennepin Livery | stable | Stable | Lars Gundersen (Livery) |

## Ogeechee Country

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Baldwin County Courthouse | courthouse | Government hall | Josiah Whitfield (Clerk of the Superior Court) |
| Brantley Dry Goods | store | General store | Hattie Brantley (Brantley Dry Goods) |
| Old State Capitol | gothcap | Government hall | Amos Reid (Keeper of the State Records) |
| St. Stephen's Church | church | Church | Reverend Thomas Ashby (St. Stephen's Church) |
| Post Office | frame | Post and assay office | Miss Lucy Mims (Postmistress) |
| Jefferson House | hotel | Inn | Mrs. Odessa Carver (Jefferson House) |
| Jefferson County Courthouse | courthouse | Government hall | Colonel Rufus Pettigrew (Tax Assessor, Jefferson County) |
| Ogeechee Forge | smithy | Smithy | Isaac Dunbar (Smith, teaches Smithing) |
| Trades Hall | store | Trade hall | Nell Varner (Tanner, teaches Leatherworking); Mrs. Clara Toombs (Seamstress, teaches Tailoring); Doc Ambrose Lyle (Druggist, teaches Tonic Brewing) |
| Louisville Livery | stable | Stable | Henry Gaines (Livery) |
| Burial Corps Office | frame | Office | Major Ezra Whitlock (U.S. Burial Corps) |
| Millen Hotel | hotel | Inn | Mrs. Delia Hart (Millen Hotel) |
| Millen Depot | depot | Station | Calvin Rhodes (Stationmaster) |

## Savannah

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| City Exchange | cityhall | Bank | Mayor Augustus Ward (City of Savannah) |
| Merchants' National Bank | bank | Bank | Mr. Lucius Pendarvis (Merchants' National Bank) |
| Cotton Exchange | exchange | Trading post | Mr. Hiram Lovell (Cotton Exchange) |
| Pulaski House | hotel | Inn | Mrs. Rosalind Fairley (Pulaski House) |
| Central of Georgia Depot | depot | Station | Elias Bowen (Central of Georgia Depot); Miss Clara Bixby (Menagerie) |
| Christ Church | church | Church | Reverend Samuel Ellis (Christ Church) |
| Savannah Medical College | hall | School or library | Dr. Cornelius Bell (Board of Health) |
| Cathedral of St. John the Baptist | cathedral3 | Church | Father Jeremiah O'Neill (Cathedral of St. John the Baptist) |
| Chatham Mechanics' Hall | castiron | Trade hall | Patrick Doyle (Ironworker, teaches Smithing); Moses Habersham (Saddler, teaches Leatherworking); Mrs. Adelaide Bryce (Dressmaker, teaches Tailoring); Dr. Felix Mendes (Apothecary, teaches Tonic Brewing); Mme. Celestine Roux (Expert Leatherworking and Tailoring, patterns) |
| Bryan Street Livery | stable | Stable | Amos Bryan (Livery) |

## The Pine Barrens

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Ironmaster's Mansion | mansion | Home | Ironmaster Benjamin Crowell (Batsto Iron Works) |
| Batsto Store | store | General store | Rebecca Sooy (Batsto Store) |
| Boarding House | frame | Inn | Mrs. Abigail Cramer (Boarding House) |
| Pleasant Mills Station | depot | Station | Lemuel Adams (Pleasant Mills Station) |
| Leeds Point Store | frame | General store | Captain Amos Somers (Leeds Point) |
| Bayman's Inn | hotel | Inn | Mrs. Patience Johnson (Bayman's Inn) |
| Leeds Point Meeting House | church | Church | Elder Nathaniel Leeds (Leeds Point Meeting) |
| Oyster Shed | shed | Works | Seth Higbee (Boatwright) |

## The Okefenokee

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Hilliard's Store | store | General store | Colonel Josiah Hilliard (Waycross Land Company); Nancy Hilliard (Hilliard's Store) |
| Tebeau House | hotel | Inn | Mrs. Beulah Tebeau (Tebeau House) |
| Turpentine Still | shed | Works | Marcus Lott (Turpentine Distiller) |
| Union Church | church | Church | Brother Isaiah Knight (Union Church) |
| Waycross Depot | depot | Station | Phineas Bird (Waycross Depot) |
| Crews Homestead | cabin | Home | Granny Delphine Crews (Crews Homestead) |
| Boat Shed | shed | Works | Obadiah Crews (Boat Shed) |
| Smokehouse | cabin | Works | Mary Ann Crews (Smokehouse) |
| Cane Mill | barn | Works | Uncle Jasper (Mends Anything) |

## The Red River Valley

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Land Office | frame | Office | Mr. Thaddeus Ryland (Northern Pacific Land Office) |
| Headquarters Hotel | hotel | Inn | Mrs. Clara Hendricks (Headquarters Hotel) |
| Fargo Smithy | smithy | Smithy | Gunnar Moe (Fargo Smithy) |
| Northern Pacific Depot | depot | Station | Elmer Pratt (Northern Pacific Depot) |
| Manager's House | frame | Home | Mr. Oliver Dalton (Bonanza Farm Manager) |
| Pembina Trading Post | store | Trading post | Baptiste Larocque (Pembina Trading Post) |
| Customs House | frame | Office | Collector Silas Freeman (U.S. Customs) |
| Pembina House | hotel | Inn | Madame Josette Gingras (Pembina House) |
| Assumption Mission | church | Church | Father Lucien Belcourt (Assumption Mission) |
| Cart Wright | smithy | Smithy | Antoine Desjarlais (Cart Wright) |

## The Lake Michigan Shore

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Jewell House | hotel | Inn | Mrs. Ellen Jewell (Jewell House) |
| Barker's Store | store | General store | John Barker (Barker's Store) |
| Trail Creek Smithy | smithy | Smithy | Henrik Lund (Trail Creek Smithy) |
| Michigan Central Depot | depot | Station | Walter Haines (Michigan Central Depot) |
| Trinity Church | church | Church | Reverend Josiah Brand (Trinity Church) |
| Lake House | hotel | Inn | Mayor Lucius Pike (St. Joseph) |
| Ship Chandler | store | General store | Gustav Ernst (Ship Chandler) |
| St. Joseph Smithy | smithy | Smithy | Jacob Kruse (St. Joseph Smithy) |
| Fruit Warehouse | warehouse | Works | Timber Agent Morris Whitlock (U.S. Land Office) |

## The Atchafalaya Basin

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Sheriff's Office | frame | Sheriff's office | Sheriff Aurelien Theriot (St. Mary Parish Sheriff) |
| Morgan Line Office | frame | Office | Captain Lucien Breaux (Morgan Line Agent) |
| Brashear House | hotel | Inn | Mrs. Eulalie Boudreaux (Brashear House) |
| Berwick Bay Store | store | General store | Adolphe Mouton (Berwick Bay Store) |
| Morgan City Smithy | smithy | Smithy | Narcisse Landry (Morgan City Smithy) |
| Louisiana and Texas Depot | depot | Station | Prosper Guidry (Louisiana and Texas Depot) |
| Sacred Heart | church | Church | Father Anselme Rouquette (Sacred Heart) |
| Pull-Boat Shed | shed | Works | Mr. Ephraim Kessler (Atchafalaya Cypress Company) |
| Chene Trading Post | store | Trading post | Placide Verret (Chene Trading Post) |
| Larose Boarding House | hotel | Inn | Mme. Azelie Larose (Larose Boarding House) |
| Boat Wright | smithy | Smithy | Ulysse Bergeron (Boat Wright) |

## The Bowery Below

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Precinct Station | frame | Sheriff's office | Inspector Cornelius Vandermeer (Metropolitan Police) |
| Grating Town Lodging | hotel | Inn | Mother Mandelbaum's Cousin Rose (Grating Town Lodging) |
| Committee Rooms | frame | Office | Mrs. Harriet Stuyvesant (Committee of Seventy) |
| Undercity Gunsmith | store | Smithy | Jakob Steinmetz (Undercity Gunsmith) |
| Beach Pneumatic Transit | depot | Station | Mr. Alfred Ely Beach (Beach Pneumatic Transit) |
| Mission of the Lost | church | Church | Reverend Amos Whitcomb (Mission of the Lost) |
| The Tombs Undercroft | cityhall | Government hall | Keeper Abner Coyle (The Tombs) |
| Sandhogs' Bunkhouse | shed | Home | Big Nora Flaherty (Sandhogs' Bunkhouse) |
| Engineer's Office | frame | Office | Miss Adelaide Farrington (Assistant Engineer) |
| Company Store | store | General store | Foreman Patrick Dwyer (Sandhog Foreman) |
| Air-Lock Smithy | smithy | Smithy | Hans Roebling (Air-Lock Smithy) |

## The Sea Islands

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| First African Baptist Church | church | Church | Mother Hagar Bailey (Hog Hammock) |
| Hog Hammock Store | store | General store | Mr. Cuffee Walker (Hog Hammock Store) |
| Praise House | cabin | Church | Miss Phoebe Grovner (Post and Praise House) |
| Island Smithy | smithy | Smithy | Joshua Hall (Island Smithy) |
| Steamboat Landing | shed | Landing office | Captain Ezra Manigault (Steamer Lizzie Baker) |
| Root Doctor's Cabin | cabin | Doctor's office | Dr. Ishmael Grant (Root Doctor) |
| Keeper's House | cabin | Home | Keeper Amos Mallory (Sapelo Light) |
| Ocean House | hotel | Inn | Mrs. Lavinia Couper (Ocean House) |
| Pilots' House | frame | Landing office | Captain Isaac Abbott (Pilots' House) |
| St. Simons Smithy | smithy | Smithy | Rufus Dart (St. Simons Smithy) |
| Dodge's Timber Mill | sawmill | Works | Mr. Anson Dodge (Dodge's Timber Mill) |
| Lighthouse Keeper's Dwelling | cabin | Home | Keeper Frederick Osborne (St. Simons Light) |
| Christ Church, Frederica | church | Church | Reverend Anselm Dodge (Christ Church, Frederica) |
| Signal Station | cabin | Station | Sergeant Willis Hart (U.S. Signal Service) |

## The Boundary Waters

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Recorder of Claims | frame | Office | Mr. Horace Pratt (Recorder of Claims) |
| Vermilion Outfitters | store | General store | Mrs. Ingrid Haugen (Vermilion Outfitters) |
| Gold Strike House | inn | Inn | Olaf Brekke (Gold Strike House) |
| Post Office | cabin | Post and assay office | Miss Clara Dunne (Postmistress) |
| Winston Smithy | smithy | Smithy | Torvald Lien (Winston Smithy) |
| Camp Doctor | cabin | Doctor's office | Dr. Asa Whitlock (Camp Doctor) |
| Vermilion Trail Stage | shed | Station | Walt Kincaid (Vermilion Trail Stage) |
| Defoe Family Camp | cabin | Home | Mrs. Rose Defoe (Defoe Family Camp) |
| Factor's House | frame | Home | Mr. Duncan Ross (Factor, Basswood House) |
| Basswood House Trade Store | store | General store | Josette Morrison (Basswood House Trade Store) |
| Voyageurs' Hall | inn | Inn | Antoine Bisson (Voyageurs' Hall) |
| Post Smithy | smithy | Smithy | Hamish Gunn (Post Smithy) |
| Guides' Lodge | cabin | Office | Joe Morrison (Guides' Lodge) |
| Canoe House | shed | Post and assay office | Ewan MacLeod (Post Clerk) |
| State Survey Camp | cabin | Office | Professor Alden Marsh (State Geological Survey) |

## Little Egypt

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Cobb House | frame | Home | Aunt Delphine Cobb (Cobb House) |
| Makanda General Store | store | General store | Mr. Lafe Hileman (Makanda General Store) |
| U.S. Secret Service | frame | Office | Operative Hiram Brooks (U.S. Secret Service) |
| Makanda Smithy | smithy | Smithy | Gus Treece (Makanda Smithy) |
| Illinois Central Depot | depot | Station | Ticket Agent Orville Plott (Illinois Central) |
| Hermit's Cabin | cabin | Home | Old Absalom Pankey (Garden of the Gods) |
| Ford's Ferry House | cabin | Landing office | Ferryman Jubal Ford (Ford's Ferry) |
| Survey Camp | shed | Office | Professor Aurelius Venn (Smithsonian Institution) |
| Halliday House | hotel | Inn | Mrs. Odile Halliday (Halliday House) |
| Levee Board | frame | Office | Engineer Thaddeus Moss (Levee Board) |
| Ohio Levee Warehouse | warehouse | Works | Captain Mercy Lindell (Steamer Belle of Cairo) |
| Cairo Smithy | smithy | Smithy | Hezekiah Fry (Cairo Smithy) |

## The Delta Ruins

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Plaquemines Parish Courthouse | hall | Government hall | Sheriff Celestin Ronquillo (Plaquemines Parish) |
| Pointe a la Hache Store | store | General store | Mr. Lucien Barthelemy (Pointe a la Hache Store) |
| St. Thomas Church | church | Church | Father Hyacinthe Duvernay (St. Thomas Church) |
| Levee Smithy | smithy | Smithy | Zenon Encalade (Levee Smithy) |
| Post Office | frame | Post and assay office | Mrs. Eulalie Morel (Postmistress) |
| Morel House | cabin | Home | Mr. Narcisse Morel (Morel House) |
| Railroad Depot | shed | Station | Conductor Ovide Lafrance (New Orleans, Fort Jackson and Gulf Railroad) |
| Fontenelle Grove House | cabin | Home | Mme. Adelaide Fontenelle (Fontenelle Grove) |
| Lugger Landing | shed | Landing office | Antun Jurisich (Lugger Landing) |
| Isleno Camp | cabin | Home | Tio Andres Molero (Isleno Camp) |
| Bar Pilots' Station | hall | Landing office | Captain Aurelien Gaudet (Bar Pilots' Station) |
| Pilottown Boarding House | hotel | Inn | Mrs. Josephine Bienvenu (Pilottown Boarding House) |
| Pilottown Smithy | smithy | Smithy | Hippolyte Treadaway (Pilottown Smithy) |
| Keeper's House | cabin | Home | Keeper Marguerite Lartigue (Head of Passes Light) |
| Jetty Works Office | frame | Works | Mr. Lowell Quint (Resident Engineer, South Pass Jetties) |

## Mammoth Cave

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Cave City Spur | depot | Station | Mr. Lyman Proctor (Cave City Spur) |
| Mammoth Cave Hotel | hotel | Inn | Mrs. Della Gaines (Mammoth Cave Hotel) |
| Dr. Vance's Cottage | frame | Home | Dr. Harriet Vance (Dr. Vance's Cottage) |
| Cave Chapel | church | Church | Reverend Josiah Coombs (Cave Chapel) |
| Hotel Smithy | smithy | Smithy | Amos Lindsey (Hotel Smithy) |
| Post Office and Store | store | Post and assay office | Miss Clara Doyle (Post Office and Store) |

## Tombstone

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Crystal Palace | saloon | Saloon | Captain Josephine Ambrose (Mentor of Every Calling) |
| Tombstone Spur Depot | station | Station | Station Agent Nell Brannigan (Tombstone Spur) |
| Tombstone Epitaph | office | Newspaper office | Editor Horace Whitlock (Tombstone Epitaph) |
| Cochise County Courthouse | brick | Government hall | Marshal Gideon Teague (City Marshal) |
| Tombstone Mercantile | store | General store | Mrs. Abigail Sorrell (Tombstone Mercantile) |
| Grand Hotel | hotel | Inn | Mr. Elias Fairweather (Grand Hotel) |
| Schieffelin Hall | adobe | Office | Profesor Tomás Arriaga (Museo Nacional, Mexico) |
| Smithy | adobe | Smithy | Rufus Calderón (Smithy) |
| Wells, Fargo & Co. | bank | Bank | Miss Henrietta Bell (Wells, Fargo & Co.) |
| Charleston Stamp Mill | warehouse | Works | Mill Boss Conrad Voss (Charleston Stamp Mill) |
| Charleston Store | store | General store | Pedro Ybarra (Charleston Store) |
| Charleston Saloon | saloon | Saloon | Deputy Sheriff Ana Villaseñor (Cochise County) |
| Contention Hotel | adobe | Inn | Mrs. Winifred Oakes (Contention Hotel) |

## The Comstock

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Masonic Hall | brick | Office | Major Cordelia Vance (Mentor of Every Calling) |
| Virginia & Truckee Depot | station | Station | Station Agent Wilbur Crandall (Virginia & Truckee Railroad) |
| Territorial Enterprise | office | Newspaper office | Editor Josiah Tolliver (Territorial Enterprise) |
| International Hotel | hotel | Inn | Profesor Tomás Arriaga (International Hotel); Mr. Bartholomew Quince (International Hotel) |
| Storey County Courthouse | brick | Government hall | Sheriff Mercy Calhoun (Storey County) |
| Halvorsen Mercantile | store | General store | Mrs. Ingrid Halvorsen (Halvorsen Mercantile) |
| Smithy | store | Smithy | Hamish Doyle (Smithy) |
| Wells, Fargo & Co. | bank | Bank | Miss Clementine Rowe (Wells, Fargo & Co.) |
| St. Mary in the Mountains | church | Church | Father Eamon Keogh (St. Mary in the Mountains) |
| Gold Hill Hotel | hotel | Inn | Mrs. Lavinia Pratt (Gold Hill Hotel) |
| Gold Hill Store | store | General store | Tobias Wren (Gold Hill Store) |
| Yellow Jacket Hoist Office | office | Works | Foreman Gwilym Rees (Yellow Jacket Mine) |
| Dayton Store | store | General store | Lorenzo Bianchi (Dayton Store) |
| Sutro Tunnel Office | office | Office | Engineer Katharina Weiss (Sutro Tunnel Company) |
| American Flat Boarding House | adobe | Inn | Mrs. Hester Gallagher (American Flat Boarding House) |

## The Altamaha

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Darien Timber Exchange | office | Bank | Doctor Nathaniel Ives (Mentor of Every Calling) |
| Darien Landing Office | depot | Landing office | Wharfinger Lemuel Pike (Darien Landing) |
| The Oglethorpe Hotel | hotel | Inn | Profesor Tomás Arriaga (The Oglethorpe Hotel); Mr. Hamilton Pruitt (The Oglethorpe Hotel) |
| McIntosh County Courthouse | courthouse | Government hall | Sheriff Absalom Reid (McIntosh County) |
| Bell's Store | store | General store | Mrs. Sophronia Bell (Bell's Store) |
| Smithy | smithy | Smithy | Moses Freeman (Smithy) |
| Post Office | office | Post and assay office | Miss Adelaide Fraser (Post Office) |
| St. Cyprian's Church | church | Church | Reverend Augustus Ward (St. Cyprian's Church) |
| Darien Sawmill | sawmill | Works | Angus MacLeod (Darien Sawmill) |
| First African Baptist Church | church | Church | Deacon Isaiah Grant (First African Baptist Church) |
| Grant House | cabin | Home | Mother Ruth Grant (The Ridge) |
| Ridge School | school | School or library | Miss Harriet Langley (Ridge School) |
| Gibbs House | cabin | Home | Mrs. Phoebe Gibbs (Butler Island) |
| Raftsmen's Shanty | cabin | Home | Raft Captain Elias Toomer (Raftsmen's Shanty) |
| Bar Pilot's House | cottage | Landing office | Pilot Jonas Haynes (Altamaha Bar Pilot) |
| General's Island Toll House | cabin | General store | Mrs. Clarissa Whitfield (General's Island Toll House) |

## Death Valley

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Pacific Coast Borax Office | office | Office | Captain Josephine Abernathy (Mentor of Every Calling); Superintendent Amos Whitlock (Pacific Coast Borax Office); Master Artisan Philomena Ashby (Master of Every Trade) |
| Stage Office | office | Station | Stage Agent Horace Lindqvist (Furnace Creek Stage Office) |
| Furnace Creek Boarding House | hotel | Inn | Profesor Tomás Arriaga (Furnace Creek Boarding House); Mrs. Winifred Oakes (Furnace Creek Boarding House) |
| Greenland Ranch Store | store | General store | Rancher Ezra Holcomb (Greenland Ranch Store) |
| Smithy | adobe | Smithy | Gustav Brandt (Smithy) |
| Assay Office | adobe | Post and assay office | Miss Lucinda Pryor (Assay Office) |
| Mule Barn | stable | Stable | Mule Skinner Jedediah Rusk (Mule Barn) |
| Borax Workers' Quarters | adobe | Home | Foreman Lin Wei (Harmony Borax Works) |
| Stovepipe Wells Station | adobe | Station | Station Keeper Abigail Marsh (Stovepipe Wells Station) |
| Well House | adobe | Home | Old Dutch Hendrik Vos (Prospector) |
| Panamint City Saloon | saloon | Saloon | Mrs. Theodosia Crane (Panamint City Saloon) |
| Kiln Boss's Cabin | adobe | Works | Kiln Boss Seamus Dooley (Wildrose Charcoal Kilns) |

## Adams County

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Quartermaster | frame | General store | Quartermaster Abner Fry (Quartermaster) |
| Mess Hall | barn | Eatery | Old Hannibal (Camp Cook) |
| Sanitary Commission Laboratory | hall | Doctor's office | Dr. Cornelia Voss (Sanitary Commission Galvanist) |
| Lutheran Seminary | hall | School or library | Reverend Samuel Schmucker (Lutheran Seminary) |
| Fahnestock Brothers | store | General store | Henry Fahnestock (Dry Goods) |
| Gettysburg Depot | depot | Station | Stationmaster Hugh Ziegler (Gettysburg Depot) |
| Carlisle Street Forge | smithy | Smithy | Jacob Weikert (Smith, teaches Smithing) |
| unnamed frame at -63, -105 | frame | Gunsmith | Corporal Eli Spangler (Armorer) |
| unnamed brickrow at -74, -105 | brickrow | General store | Mrs. Harriet Bayly (Outfitter) |

## Washington City

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| The Willard | hotel | Inn | General James Garfield (War Department); Mr. Henry Willard (The Willard) |
| Riggs and Company | bank | Bank | Mr. George Riggs (Riggs and Company) |
| Center Market | castiron | Trading post | Mrs. Dorcas Lane (Center Market) |
| The Smithsonian Institution | redcastle | Fort | Professor Joseph Henry (Secretary of the Smithsonian) |
| Foggy Bottom Gasworks | castiron | Works | Engineer Walter Pike (Washington Gas Light) |
| Navy Yard Machine Shop | castiron | Works | Chief Machinist Owen Reilly (Navy Yard, teaches Smithing); Mrs. Hester Calloway (Saddler, teaches Leatherworking) |
| Navy Yard Stores | warehouse | Smithy | Master Armorer Thomas Rodman (Expert Smithing, plans) |

## The Wilderness

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Spotsylvania Courthouse | cityhall | Government hall | Mother Agnes Tyree (Mentor of Every Calling); Judge Alexander Pendleton (Spotsylvania Courthouse) |
| Quartermaster | frame | General store | Quartermaster Jubal Tate (Quartermaster) |
| Mess Barn | barn | Eatery | Aunt Delphine (Camp Cook) |
| Sanford's Store | store | General store | Miss Lavinia Sanford (Sanford's Store) |
| Spotsylvania Depot | depot | Station | Stationmaster Tobias Marye (Spotsylvania Depot) |
| Courthouse Forge | smithy | Smithy | Hezekiah Bowling (Smith, teaches Smithing) |

## Richmond

| Building | Kind | Room needed | Who is inside |
|---|---|---|---|
| Exchange Bank | exchange | Bank | Mr. Thomas Branch (Exchange Bank) |
| unnamed brickrow at 93, 29 | brickrow | Trading post | Mr. Lewis Ginter (Shockoe Tobacco Exchange) |
| The Spotswood | hotel | Inn | Mrs. Annabelle Carrington (The Spotswood) |
| Tredegar Iron Works | ironworks | Works | Superintendent Ada Rhodes (Tredegar Iron Works); Master Founder Jacob Delaney (Tredegar, teaches Smithing); Mrs. Judith Harvie (Saddler, teaches Leatherworking) |
| St. John's Church | church | Church | Mrs. Sallie Putnam (St. John's Church) |
| unnamed brownstone at -30, -149 | brownstone | Inn | Ezekiel Booker (Innkeeper); Mrs. Hattie Moss (Menagerie) |
| unnamed brickrow at -55, -148 | brickrow | Workshop | Mrs. Nora Quimby (Charmwork Trainer) |

## Waiting for a building of their own

These people stand by a building whose room doesn't fit their trade, so they stayed out front.

| Map | Who | Stands by | Their trade |
|---|---|---|---|
| Sundown Reach | Old Kettle (Retired Marshal) | Livery | Sheriff's office |
| Sundown Reach | Clementine Pruitt (Dressmaker) | Livery | Clothier |
| Sundown Reach | Doc Mabry (Apothecary) | Grand Hotel | Doctor's office |
| the Basin | Doc Amaranth Wells (Surgeon and Chemist) | The Dry Well | Doctor's office |
| the Basin | Dolores Vega (Outfitter) | Ashfall Inn | General store |
| Phoenix | Mrs. Adelaide Finch (Clothier) | Phoenix Union Station | Clothier |
| Phoenix | Don Ramón Ibarra (Arena Master) | Phoenix Union Station | Arena office |
| New Orleans | Big Jim Corrigan (Arena Master) | Union Depot | Arena office |
| Minneapolis | Gunnar Thorsen (Postmaster) | Pence Opera House | Post and assay office |
| Minneapolis | Mrs. Henrietta Pike (Innkeeper) | Union Depot | Inn |
| Minneapolis | Miss Josephine Abernathy (Clothier) | Union Depot | Clothier |
| Savannah | Elias Fenwick (Innkeeper) | Central of Georgia Depot | Inn |
| Savannah | Samuel Freeman (Clothier) | Central of Georgia Depot | Clothier |
| Savannah | Master Konrad Vogel (Expert Smithing, plans) | Chatham Mechanics' Hall | Smithy |
| The Okefenokee | Lottie Bramble (Innkeeper) | Waycross Depot | Inn |
| Little Egypt | Miss Arletta Sims (Postmistress) | Boarding House | Post and assay office |
| Adams County | Dr. John O'Neal (Physician, teaches Tonic Brewing) | Gettysburg National Bank | Doctor's office |
| Washington City | Mme. Elizabeth Keckley (Dressmaker, teaches Tailoring) | Navy Yard Machine Shop | Clothier |
| The Wilderness | Mr. Beverley Dodd (Postmaster) | Spotsylvania Courthouse | Post and assay office |
| Richmond | Mme. Celestine Dubois (Dressmaker, teaches Tailoring) | Tredegar Iron Works | Clothier |
| Richmond | Dr. Hunter McGuire (Surgeon, teaches Tonic Brewing) | Tredegar Iron Works | Doctor's office |
| Richmond | Octavius Bell (Clothier) | brownstone | Clothier |
| Chicago | Señora Pilar Vega (Arena Master) | Great Central Depot | Arena office |
| Richmond | Mrs. Delphine Tate (Arena Master) | Broad Street Depot | Arena office |

