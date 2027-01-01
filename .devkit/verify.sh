#!/bin/bash
# Comprobaciones que deben pasar antes de entregar. Sin red ni servicios externos.
set -e
npm test &
tests=$!
npm run build &
build=$!
wait $tests
wait $build
# El resto del repo arrastra errores de lint previos: se exige en lo nuevo.
npx eslint src/users/UserPasswordActions.tsx src/users/password.ts
