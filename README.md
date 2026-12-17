# Kakani Homes — kakanihomes.com

Static site, generated from the property section of `priteshkakani/kakani-advisory`:

    cd ../kakani-advisory/src && python3 homes.py ../../kakani-homes
    cd ../../kakani-homes && python3 tests/test_homes.py

Do not edit the HTML here by hand; change `src/property.py`, `src/property2.py`, `src/homes.py`, `src/homes.css`
or `assets/property.js` in kakani-advisory and rebuild. Leads go to the same Firebase project and CRM as kakaniwealth.com.
Sample listings live in `assets/propsamples.js` (`KW_SHOW_SAMPLES`).
