/**
 * The complete chronological aircraft registry (1903–2026), transcribed from
 * the "Complete Global Aircraft Registry" master edition. Compact tuples keep
 * all ~123 landmark aircraft in one place; `derive.ts` enriches each into a
 * full record (structures, operations, physics, abilities, limits) by class.
 *
 * Tuple: [year, name, type/category, origin, milestone]
 */

export type RegistryTuple = [number, string, string, string, string];

export const REGISTRY_1903_2026: RegistryTuple[] = [
  // ---- Era I-A: 1903–1908, Dawn of Powered Flight ----
  [1903, 'Wright Flyer I', 'Canard Biplane', 'USA', 'First controlled powered flight, Dec 17'],
  [1904, 'Wright Flyer II', 'Canard Biplane', 'USA', 'First circular flights at Huffman Prairie'],
  [1906, 'Zeppelin LZ 2', 'Rigid Dirigible Airship', 'Germany', 'Twin-engine rigid aluminum airship'],
  [1906, 'Santos-Dumont 14-bis', 'Canard Biplane', 'Brazil/France', 'First official FAI speed record (41.3 km/h)'],
  [1907, 'Voisin 1907 (Delagrange No.1)', 'Pusher Biplane', 'France', 'First Voisin production biplane'],
  [1907, 'Blériot V', 'Canard Monoplane', 'France', 'Early Blériot monoplane hops'],
  [1907, 'Nulli Secundus', 'Semi-Rigid Airship', 'UK', 'First powered British Army airship'],
  [1907, 'Breguet-Richet Gyroplane No.1', 'Quad-Rotor Experimental', 'France', 'First rotary-wing craft to lift a person'],
  [1907, 'Cornu Helicopter', 'Twin-Rotor Helicopter', 'France', 'First piloted vertical takeoff (tethered)'],
  [1907, 'AEA Cygnet', 'Tetrahedral Glider/Kite', 'Canada/USA', 'Bell manned glider'],
  [1908, 'AEA Red Wing', 'Pusher Biplane', 'USA', 'First public powered flight demo in US'],
  [1908, 'AEA White Wing', 'Pusher Biplane', 'USA', 'Introduced hinged wingtip ailerons'],
  [1908, 'AEA June Bug', 'Pusher Biplane', 'USA', 'Won Scientific American Trophy (1 km+)'],
  [1908, 'Blériot VIII', 'Tractor Monoplane', 'France', 'Trailing-edge ailerons & stick/rudder bar'],
  [1908, 'British Army Aeroplane No.1', 'Pusher Biplane', 'UK', 'First official powered flight in UK (S. Cody)'],
  [1908, 'AEA Silver Dart', 'Pusher Biplane', 'Canada', 'First powered flight in Canada'],

  // ---- Era I-B: 1909–1913 ----
  [1909, 'Blériot XI', 'Tractor Monoplane', 'France', 'First airplane to cross English Channel'],
  [1909, 'Blackburn First Monoplane', 'Tractor Monoplane', 'UK', 'First Robert Blackburn aircraft'],
  [1909, 'Breguet Type I', 'Tractor Biplane', 'France', 'Early Breguet tractor biplane'],
  [1909, 'Short Biplane No.2', 'Pusher Biplane', 'UK', 'Won Daily Mail circular-mile prize'],
  [1910, 'São Paulo High-Wing Monoplane', 'High-Wing Monoplane', 'Brazil', 'First aircraft built & flown in Latin America'],
  [1910, 'Fabre Hydravion', 'Canard Floatplane', 'France', "World's first powered seaplane takeoff"],
  [1910, 'Vlaicu I', 'Twin-Prop Monoplane', 'Romania', 'Coaxial-propeller monoplane'],
  [1910, 'Bristol Boxkite', 'Pusher Biplane Trainer', 'UK', 'First major British production military trainer'],
  [1911, 'Caudron Type B', 'Two-Seat Biplane', 'France', 'Early Caudron multi-seat biplane'],
  [1911, 'Blackburn Mercury', 'Tractor Monoplane', 'UK', 'Two-seat monoplane trainer'],
  [1911, 'Voisin Canard Amphibious', 'Canard Biplane', 'France', 'First amphibian flown over the Seine'],
  [1912, 'Royal Aircraft Factory B.E.2', 'Two-Seat Tractor Biplane', 'UK', 'Designed by Geoffrey de Havilland for RFC'],
  [1912, 'Avro Type F', 'Enclosed Monoplane', 'UK', 'First enclosed-cabin monoplane'],
  [1912, 'Deperdussin Monocoque', 'Racing Monoplane', 'France', 'Monocoque hit 169.7 km/h'],
  [1913, 'Bristol T.B.8', 'Two-Seat Tractor Biplane', 'UK', 'Early reconnaissance/light bomber biplane'],
  [1913, 'Sikorsky Russky Vityaz', '4-Engine Biplane', 'Russia', 'Four-engine giant biplane'],

  // ---- Era II-A: 1914–1917, WWI ----
  [1914, 'Benoist XIV', 'Biplane Flying Boat Airliner', 'USA', 'First scheduled commercial airline service'],
  [1914, 'Bristol Scout', 'Single-Seat Biplane Scout', 'UK', 'Early fast scout; 374 built'],
  [1914, 'Nieuport 10', 'Sesquiplane Scout', 'France', 'Sesquiplane scout & naval floatplane'],
  [1915, 'Airco DH.1', 'Pusher Fighter', 'UK', 'Early DH pusher'],
  [1915, 'Gotha G.I', 'Twin Bomber', 'Germany', 'Early Gotha twin bomber'],
  [1915, 'Zeppelin-Staaken V.G.O.I', 'Giant Multi-Engine Bomber', 'Germany', 'Massive 42 m span heavy bomber'],
  [1915, 'Fokker E.I Eindecker', 'Synchronized-Gun Monoplane', 'Germany', 'First true fighter with interrupter gear'],
  [1915, 'Nieuport 11 Bébé', 'Sesquiplane Fighter', 'France', 'Ended the Fokker Scourge'],
  [1916, 'Grigorovich M-9', 'Biplane Flying Boat', 'Russia', 'First flying boat to perform a loop'],
  [1916, 'Nieuport 17', 'Sesquiplane Fighter', 'France', 'Iconic WWI allied ace fighter'],
  [1916, 'Sopwith Pup', 'Single-Seat Biplane Fighter', 'UK', 'Praised for docile, agile handling'],
  [1916, 'Boeing Model 1 (B & W)', 'Two-Seat Floatplane', 'USA', 'First aircraft built by William Boeing'],
  [1916, 'SPAD S.VII', 'Inline Fighter', 'France', 'High-speed V8 fighter'],
  [1916, 'Royal Aircraft Factory S.E.5', 'Single-Seat Biplane Fighter', 'UK', 'Fast, stable premier British WWI fighter'],
  [1917, 'Nieuport 28', 'Single-Seat Biplane Fighter', 'France', 'First fighter flown by USAS in combat'],
  [1917, 'Fokker Dr.I Dreidecker', 'Triplane Fighter', 'Germany', 'Cantilevered triplane flown by Richthofen'],
  [1917, 'Vickers Vimy', 'Twin-Engine Heavy Bomber', 'UK', 'First nonstop Atlantic crossing (1919)'],

  // ---- Era II-B: 1918–1925 ----
  [1918, 'Fokker D.VII', 'Cantilever Biplane Fighter', 'Germany', 'Surrendered by name in Armistice'],
  [1918, 'Fokker D.VIII', 'Parasol Fighter', 'Germany', 'Late-war technical milestone'],
  [1918, 'Junkers D.I', 'All-Metal Fighter', 'Germany', 'All-metal monoplane fighter'],
  [1918, 'Kettering Bug', 'Gyro-Guided Aerial Torpedo', 'USA', 'Early unmanned expendable drone'],
  [1919, 'Farman F.60 Goliath', 'Converted Twin-Prop Airliner', 'France', 'Carried 12–14 passengers London–Paris'],
  [1919, 'de Havilland DH.16', 'Cabin Airliner', 'UK', 'Purpose-built cabin airliner'],
  [1919, 'Vickers Vimy Commercial', 'Twin-Engine Airliner', 'UK', 'First twin-engine British commercial airliner'],
  [1919, 'Fokker F.II', 'High-Wing Cabin Airliner', 'Netherlands', 'First in Fokker airliner line'],
  [1920, 'Cierva C.1', 'Autogyro', 'Spain', 'Proved rotor autorotation on ground'],
  [1921, 'Caproni Ca.60', 'Triplane Boat', 'Italy', 'Nine-wing transatlantic flying boat'],
  [1921, 'Douglas Cloudster', 'Biplane', 'USA', 'First Douglas aircraft'],
  [1922, 'Vought VE-7SF', 'Carrier Fighter', 'USA', 'First US carrier takeoff'],
  [1923, 'Boeing XPW-9', 'Fighter', 'USA', 'Early postwar military design'],
  [1923, 'USS Shenandoah (ZR-1)', 'Rigid Airship', 'USA', 'First US rigid airship'],
  [1924, 'Douglas World Cruiser', 'Floatplane', 'USA', 'First round-the-world flight'],
  [1924, 'Fokker F.VII', 'Trimotor Airliner', 'Netherlands', 'Classic trimotor airliner'],
  [1924, 'Tupolev ANT-2', 'All-Metal High-Wing Monoplane', 'USSR', 'First Soviet all-metal corrugated aircraft'],
  [1925, 'Boeing 40', 'Mailplane', 'USA', 'Airmail pioneer'],
  [1925, 'Curtiss R3C-1', 'Racer', 'USA', 'Schneider Trophy racer'],

  // ---- Era III-A: 1926–1929 ----
  [1926, 'Ford Trimotor (4-AT/5-AT)', 'Trimotor All-Metal Airliner', 'USA', '199 built; "Tin Goose"'],
  [1927, 'Ryan NYP Spirit of St. Louis', 'Long-Range Monoplane', 'USA', 'First solo nonstop transatlantic flight'],
  [1927, 'Lockheed Vega', 'Cantilever High-Wing', 'USA', 'Earhart & Wiley Post record flights'],
  [1928, 'Sikorsky S-38', 'Sesquiplane Amphibian', 'USA', 'Enabled Pan Am Caribbean expansion'],
  [1928, 'Curtiss Robin', 'Cabin Touring Monoplane', 'USA', 'Early endurance refueling records'],
  [1929, 'Dornier Do X', '12-Engine Flying Boat', 'Germany/CH', 'Carried 169 people; 56 t MTOW'],

  // ---- Era III-B: 1930–1934 ----
  [1930, 'Junkers Ju 52', 'Corrugated Metal Airliner', 'Germany', '4,845 built; European transport mainstay'],
  [1931, 'Boeing Model 215 / B-9', 'Monoplane Bomber', 'USA', 'First Boeing monoplane bomber'],
  [1931, 'de Havilland DH.82 Tiger Moth', 'Biplane Primary Trainer', 'UK', '8,868 built; WWII RAF trainer'],
  [1932, 'Boeing P-26 Peashooter', 'All-Metal Pursuit Fighter', 'USA', 'First USAAC all-metal monoplane fighter'],
  [1932, 'Northrop Gamma', 'Stressed-Skin Mailplane', 'USA', 'Pioneered multicellular wing structure'],
  [1933, 'Boeing 247', 'Twin-Engine Airliner', 'USA', 'First modern all-metal low-wing twin airliner'],
  [1933, 'Tupolev ANT-25', 'Long-Range Record Plane', 'USSR', 'Transpolar record, 7,200+ km range'],
  [1933, 'Polikarpov I-16', 'Cantilever Fighter', 'USSR', 'First low-wing cantilever fighter w/ retractable gear'],
  [1934, 'Douglas DC-2', '14-Seat Twin Airliner', 'USA', 'MacRobertson Race 2nd overall'],
  [1934, 'de Havilland DH.88 Comet', 'Twin Long-Range Racer', 'UK', 'Won MacRobertson Race'],

  // ---- Era III-C: 1935–1938 ----
  [1935, 'Heinkel He 111', 'Airliner/Medium Bomber', 'Germany', '6,508 built; elliptical wing'],
  [1935, 'Boeing B-17 Flying Fortress', '4-Engine Heavy Bomber', 'USA', '12,731 built; strategic bomber'],
  [1935, 'Messerschmitt Bf 109', 'Single-Seat Interceptor', 'Germany', '~34,000 built; most-produced fighter'],
  [1935, 'Hawker Hurricane', 'Single-Seat Fighter', 'UK', '14,583 built; RAF backbone 1940'],
  [1935, 'Douglas DC-3', 'Twin-Engine Airliner', 'USA', '~16,000 built; made air travel profitable'],
  [1936, 'Supermarine Spitfire', 'Elliptical-Wing Fighter', 'UK', '20,351+ built; R.J. Mitchell design'],
  [1936, 'Focke-Wulf Fw 61', 'Twin-Rotor Helicopter', 'Germany', 'First practical fully controllable helicopter'],
  [1936, 'Short Empire', '4-Engine Flying Boat', 'UK', 'Imperial Airways long-haul mail'],
  [1937, 'Lockheed 14 Super Electra', '14-Seat Twin Transport', 'USA', 'Hughes 1938 round-the-world record'],
  [1938, 'Piper J-3 Cub', 'Tandem Light Trainer', 'USA', '19,888 built; CPTP training icon'],
  [1938, 'Boeing 314 Clipper', 'Transoceanic Flying Boat', 'USA', 'Pan Am transatlantic service'],
  [1938, 'Boeing 307 Stratoliner', 'Pressurized 4-Eng Airliner', 'USA', 'First pressurized commercial airliner'],

  // ---- Era IV: 1939–1945 ----
  [1939, 'Mitsubishi A6M Zero', 'Carrier-Capable Fighter', 'Japan', '10,939 built; unmatched range/agility'],
  [1939, 'Heinkel He 178', 'Experimental Turbojet', 'Germany', "World's first pure turbojet flight"],
  [1940, 'North American P-51 Mustang', 'Long-Range Escort Fighter', 'USA', 'Laminar-flow wing; escorted bombers to Berlin'],
  [1942, 'Messerschmitt Me 262', 'Twin-Jet Fighter-Bomber', 'Germany', 'First operational jet fighter'],
  [1942, 'Boeing B-29 Superfortress', 'Pressurized Heavy Bomber', 'USA', 'Remote-controlled turrets, 3,250 mi range'],
  [1943, 'Gloster Meteor', 'Twin-Jet Fighter', 'UK', 'Only Allied jet in WWII combat'],

  // ---- Era V: 1946–1979 ----
  [1946, 'Bell X-1', 'Supersonic Rocket Plane', 'USA', 'First piloted Mach 1 flight (Yeager, 1947)'],
  [1949, 'de Havilland DH.106 Comet', 'Commercial Jet Airliner', 'UK', "World's first commercial jetliner"],
  [1952, 'Boeing B-52 Stratofortress', '8-Engine Strategic Bomber', 'USA', 'Intercontinental jet bomber, 70+ years service'],
  [1955, 'Sud Aviation SE 210 Caravelle', 'Rear-Engine Jet Airliner', 'France', 'Pioneered aft-mounted engines'],
  [1955, 'Lockheed U-2 Dragon Lady', 'High-Altitude Recon', 'USA', 'Intel above 70,000 ft'],
  [1957, 'Boeing 707', '4-Engine Jet Airliner', 'USA', 'Launched mass jet travel'],
  [1964, 'Lockheed SR-71 Blackbird', 'Mach 3.2+ Recon Jet', 'USA', 'Fastest jet-powered aircraft'],
  [1967, 'Boeing 737', 'Narrow-Body Twinjet', 'USA', '12,772+ built; best-selling jetliner'],
  [1969, 'Boeing 747', 'Wide-Body Quadjet', 'USA', "World's first wide-body jumbo jet"],
  [1969, 'BAC/Aérospatiale Concorde', 'Supersonic Airliner', 'UK/France', 'Mach 2.04 transatlantic service'],
  [1972, 'Airbus A300', 'Twin-Engine Widebody', 'Europe', "World's first twin-engine widebody"],

  // ---- Era VI: 1980–2026 ----
  [1987, 'Airbus A320', 'Fly-By-Wire Narrowbody', 'Europe', 'First airliner with full digital FBW/sidesticks'],
  [1989, 'Bell Boeing V-22 Osprey', 'Military Tiltrotor', 'USA', 'First production tiltrotor'],
  [1989, 'Northrop B-2 Spirit', 'Stealth Flying Wing', 'USA', 'Low-observable strategic bomber'],
  [1994, 'Boeing 777', 'Long-Range Twin Widebody', 'USA', "World's largest twinjet"],
  [1997, 'Lockheed Martin F-22 Raptor', '5th-Gen Stealth Fighter', 'USA', 'Supercruise, thrust vectoring'],
  [2005, 'Airbus A380', 'Double-Deck Superjumbo', 'Europe', "World's largest passenger airliner"],
  [2006, 'Lockheed Martin F-35A', 'Multirole Stealth Fighter', 'USA', 'CTOL/STOVL/carrier variants'],
  [2009, 'Boeing 787 Dreamliner', 'Composite Twin Widebody', 'USA', 'First primarily composite airliner'],
  [2013, 'Airbus A350 XWB', 'Composite Long-Haul Twin', 'Europe', 'World longest nonstop route (900ULR)'],
  [2017, 'COMAC C919', 'Narrow-Body Twinjet', 'China', 'Entered commercial service 2023'],
  [2020, 'Boeing 777X (777-9)', 'Folding-Wingtip Widebody', 'USA', 'GE9X & folding composite wingtips'],
  [2023, 'Northrop Grumman B-21 Raider', '6th-Gen Stealth Bomber', 'USA', 'Lambda-wing strategic stealth bomber'],
  [2024, 'Boom XB-1 Demonstrator', 'Civil Supersonic Testbed', 'USA', 'First independent civil supersonic flight'],
  [2025, 'NASA X-59 QueSST', 'Quiet Supersonic', 'USA', 'Mach 1.1 quiet thump, 2026'],
  [2025, 'Joby S4', 'Electric VTOL', 'USA', 'eVTOL certification TIA'],
  [2026, 'Archer Midnight', 'Electric VTOL', 'USA', 'eVTOL certification TIA'],
];

export const REGISTRY_COUNT = REGISTRY_1903_2026.length;
