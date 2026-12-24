# Classification report

Generated from `data/pm.csv` by `npm run classify:report`.

- CSV rows: 1498
- Dropped (blank debut): 72
- Tombstones (invalid, nonblank debut): 0
- Future debut (hidden until then, as of 2026-12-24): 0
- Stored rows: 1426

## Rows per flag

| flag | rows |
|---|---:|
| is_costume | 288 |
| is_mega | 52 |
| is_primal (part of the Mega filter) | 2 |
| is_shadow | 0 |
| is_dynamax | 0 |
| is_gigantamax | 14 |
| region = alola | 18 |
| region = galarian | 21 |
| region = hisuian | 12 |
| region = paldean | 1 |
| is_alternate_form | 136 |
| is_gender_variant | 13 |
| is_baby | 32 |
| species is_legendary | 68 |
| species is_mythical | 22 |
| species is_ultra_beast | 9 |
| (no form flag: plain / base form) | 859 |

## Per suffix token

| token | rows | dex | classified as |
|---|---:|---|---|
| `.c* (costume segment only)` | 195 | 1, 2, 3, 4, 5, 6 … (101) | costume / gender, costume |
| `.f00` | 1 | 327 | alternate |
| `.f01` | 1 | 327 | alternate |
| `.f02` | 1 | 327 | alternate |
| `.f03` | 1 | 327 | alternate |
| `.f04` | 1 | 327 | alternate |
| `.f05` | 1 | 327 | alternate |
| `.f06` | 1 | 327 | alternate |
| `.f07` | 1 | 327 | alternate |
| `.f08` | 1 | 327 | alternate |
| `.f2020` | 1 | 79 | costume |
| `.f2021` | 1 | 80 | costume |
| `.f2022` | 1 | 199 | costume |
| `.fADVENTURE_HAT_2020` | 1 | 25 | costume |
| `.fALOLA` | 18 | 19, 20, 26, 27, 28, 37 … (18) | region:alola |
| `.fALTERED` | 1 | 487 | base form (not alternate) |
| `.fAMPED` | 1 | 849 | base form (not alternate) |
| `.fANTIQUE` | 2 | 854, 855 | alternate |
| `.fARCHIPELAGO` | 1 | 666 | alternate |
| `.fARIA` | 1 | 648 | base form (not alternate) |
| `.fATTACK` | 1 | 386 | alternate |
| `.fAUTUMN` | 2 | 585, 586 | alternate |
| `.fAVERAGE` | 4 | 710, 711 | base form (not alternate), costume / base form (not alternate) |
| `.fBAILE` | 1 | 741 | base form (not alternate) |
| `.fBB_2026` | 1 | 25 | costume |
| `.fBLACK` | 1 | 646 | alternate |
| `.fBLUE` | 3 | 669, 670, 671 | alternate |
| `.fBLUE_STRIPED` | 1 | 550 | alternate |
| `.fBURMY_PLANT` | 1 | 412 | base form (not alternate) |
| `.fBURMY_SANDY` | 1 | 412 | alternate |
| `.fBURMY_TRASH` | 1 | 412 | alternate |
| `.fBURN` | 1 | 649 | alternate |
| `.fCHILL` | 1 | 649 | alternate |
| `.fCOIN_A1` | 1 | 999 | costume |
| `.fCONTINENTAL` | 1 | 666 | alternate |
| `.fCOSTUME_2020` | 4 | 25, 94, 131, 302 | costume |
| `.fCROWNED_SHIELD` | 1 | 889 | alternate |
| `.fCROWNED_SWORD` | 1 | 888 | alternate |
| `.fDANDY` | 1 | 676 | alternate |
| `.fDAWN_WINGS` | 1 | 800 | alternate |
| `.fDEBUTANTE` | 1 | 676 | alternate |
| `.fDEFENSE` | 1 | 386 | alternate |
| `.fDIAMOND` | 1 | 676 | alternate |
| `.fDIWALI_2024` | 1 | 25 | costume |
| `.fDOUSE` | 1 | 649 | alternate |
| `.fDUSK` | 1 | 745 | alternate |
| `.fDUSK_MANE` | 1 | 800 | alternate |
| `.fEAST_SEA` | 2 | 422, 423 | alternate |
| `.fELEGANT` | 1 | 666 | alternate |
| `.fFALL_2019` | 4 | 1, 4, 7, 25 | costume |
| `.fFAMILY_OF_FOUR` | 1 | 925 | alternate |
| `.fFAMILY_OF_THREE` | 1 | 925 | base form (not alternate) |
| `.fFEMALE` | 6 | 592, 593, 668, 678, 876, 916 | gender |
| `.fFLYING_01` | 1 | 25 | costume |
| `.fFLYING_02` | 1 | 25 | costume |
| `.fFLYING_03` | 1 | 25 | costume |
| `.fFLYING_04` | 1 | 25 | costume |
| `.fFLYING_5TH_ANNIV` | 1 | 25 | costume |
| `.fFLYING_OKINAWA` | 1 | 25 | costume |
| `.fFULL_BELLY` | 1 | 877 | base form (not alternate) |
| `.fGALARIAN` | 20 | 52, 77, 78, 79, 80, 83 … (18) | region:galarian / region:galarian, costume |
| `.fGALARIAN_STANDARD` | 1 | 555 | region:galarian |
| `.fGARDEN` | 1 | 666 | alternate |
| `.fGIGANTAMAX` | 14 | 3, 6, 9, 12, 25, 52 … (14) | gigantamax |
| `.fGOFEST_2022` | 1 | 25 | costume |
| `.fGOFEST_2024_MSCARF` | 1 | 197 | costume |
| `.fGOFEST_2024_MTIARA` | 2 | 25, 133 | costume |
| `.fGOFEST_2024_SSCARF` | 1 | 196 | costume |
| `.fGOFEST_2024_STIARA` | 2 | 25, 133 | costume |
| `.fGOFEST_2025_GOGGLES_BLUE` | 1 | 25 | costume |
| `.fGOFEST_2025_GOGGLES_RED` | 1 | 25 | costume |
| `.fGOFEST_2025_GOGGLES_YELLOW` | 1 | 25 | costume |
| `.fGOFEST_2025_MONOCLE_BLUE` | 1 | 25 | costume |
| `.fGOFEST_2025_MONOCLE_RED` | 1 | 25 | costume |
| `.fGOFEST_2025_MONOCLE_YELLOW` | 1 | 25 | costume |
| `.fGOFEST_2025_TRAIN_CONDUCTOR` | 1 | 870 | costume |
| `.fGOTOUR_2024_A` | 1 | 25 | costume |
| `.fGOTOUR_2024_A_02` | 1 | 25 | costume |
| `.fGOTOUR_2024_B` | 1 | 25 | costume |
| `.fGOTOUR_2024_B_02` | 1 | 25 | costume |
| `.fGOTOUR_2025_A` | 1 | 25 | costume |
| `.fGOTOUR_2025_A_02` | 1 | 25 | costume |
| `.fGOTOUR_2025_B` | 1 | 25 | costume |
| `.fGOTOUR_2025_B_02` | 1 | 25 | costume |
| `.fGOTOUR_2026_A` | 1 | 25 | costume |
| `.fGOTOUR_2026_A_02` | 1 | 25 | costume |
| `.fGOTOUR_2026_B` | 1 | 25 | costume |
| `.fGOTOUR_2026_B_02` | 1 | 25 | costume |
| `.fGOTOUR_2026_C` | 1 | 25 | costume |
| `.fGOTOUR_2026_C_02` | 1 | 25 | costume |
| `.fHEART` | 1 | 676 | alternate |
| `.fHERO` | 2 | 888, 889 | base form (not alternate) |
| `.fHIGH_PLAINS` | 1 | 666 | alternate |
| `.fHISUIAN` | 12 | 58, 59, 100, 101, 157, 211 … (12) | region:hisuian |
| `.fHORIZONS` | 1 | 25 | costume |
| `.fICY_SNOW` | 1 | 666 | alternate |
| `.fINCARNATE` | 3 | 641, 642, 645 | base form (not alternate) |
| `.fJEJU` | 1 | 25 | costume |
| `.fJUNGLE` | 1 | 666 | alternate |
| `.fKABUKI` | 1 | 676 | alternate |
| `.fKARIYUSHI` | 1 | 25 | costume |
| `.fKURTA` | 1 | 25 | costume |
| `.fLA_REINE` | 1 | 676 | alternate |
| `.fLAND` | 1 | 492 | base form (not alternate) |
| `.fLARGE` | 4 | 710, 711 | alternate, costume / alternate |
| `.fLOW_KEY` | 1 | 849 | alternate |
| `.fMALE` | 1 | 876 | base form (not alternate) |
| `.fMARINE` | 1 | 666 | alternate |
| `.fMATRON` | 1 | 676 | alternate |
| `.fMEADOW` | 1 | 666 | base form (not alternate) |
| `.fMEGA` | 48 | 3, 9, 15, 18, 65, 71 … (48) | mega |
| `.fMEGA_X` | 2 | 6, 150 | mega |
| `.fMEGA_Y` | 2 | 6, 150 | mega |
| `.fMIDDAY` | 1 | 745 | base form (not alternate) |
| `.fMIDNIGHT` | 1 | 745 | alternate |
| `.fMODERN` | 1 | 666 | alternate |
| `.fMONSOON` | 1 | 666 | alternate |
| `.fNATURAL` | 1 | 676 | base form (not alternate) |
| `.fNORMAL` | 2 | 646, 649 | base form (not alternate) |
| `.fOCEAN` | 1 | 666 | alternate |
| `.fORANGE` | 3 | 669, 670, 671 | alternate |
| `.fORDINARY` | 1 | 647 | base form (not alternate) |
| `.fORIGIN` | 3 | 483, 484, 487 | alternate |
| `.fOVERCAST` | 1 | 421 | base form (not alternate) |
| `.fPALDEA` | 1 | 194 | region:paldean |
| `.fPAU` | 1 | 741 | alternate |
| `.fPHARAOH` | 1 | 676 | alternate |
| `.fPHONY` | 2 | 854, 855 | base form (not alternate) |
| `.fPOLAR` | 1 | 666 | alternate |
| `.fPOMPOM` | 1 | 741 | alternate |
| `.fPOP_STAR` | 1 | 25 | costume |
| `.fPRIMAL` | 2 | 382, 383 | primal |
| `.fRAINY` | 1 | 351 | alternate |
| `.fRED` | 3 | 669, 670, 671 | base form (not alternate) |
| `.fRED_STRIPED` | 1 | 550 | alternate |
| `.fRESOLUTE` | 1 | 647 | alternate |
| `.fRIVER` | 1 | 666 | alternate |
| `.fROCK_STAR` | 1 | 25 | costume |
| `.fSANDSTORM` | 1 | 666 | alternate |
| `.fSAVANNA` | 1 | 666 | alternate |
| `.fSENSU` | 1 | 741 | alternate |
| `.fSHIELD` | 1 | 681 | base form (not alternate) |
| `.fSHOCK` | 1 | 649 | alternate |
| `.fSKY` | 1 | 492 | alternate |
| `.fSMALL` | 4 | 710, 711 | alternate, costume / alternate |
| `.fSNOWY` | 1 | 351 | alternate |
| `.fSPEED` | 1 | 386 | alternate |
| `.fSPRING` | 2 | 585, 586 | base form (not alternate) |
| `.fSPRING_2026` | 1 | 222 | costume |
| `.fSPRING_2026_A` | 1 | 132 | costume |
| `.fSPRING_2026_B` | 1 | 132 | costume |
| `.fSTANDARD` | 1 | 555 | base form (not alternate) |
| `.fSTAR` | 1 | 676 | alternate |
| `.fSUMMER` | 2 | 585, 586 | alternate |
| `.fSUMMER_2023` | 1 | 142 | costume |
| `.fSUMMER_2023_A` | 1 | 25 | costume |
| `.fSUMMER_2023_B` | 1 | 25 | costume |
| `.fSUMMER_2023_C` | 1 | 25 | costume |
| `.fSUMMER_2023_D` | 1 | 25 | costume |
| `.fSUMMER_2023_E` | 1 | 25 | costume |
| `.fSUN` | 1 | 666 | alternate |
| `.fSUNNY` | 2 | 351, 421 | alternate |
| `.fSUPER` | 4 | 710, 711 | alternate, costume / alternate |
| `.fSWIM_2025` | 1 | 54 | costume |
| `.fTHERIAN` | 3 | 641, 642, 645 | alternate |
| `.fTHREE` | 1 | 982 | alternate |
| `.fTSHIRT_01` | 1 | 25 | costume |
| `.fTSHIRT_02` | 1 | 25 | costume |
| `.fTSHIRT_03` | 1 | 25 | costume |
| `.fTUNDRA` | 1 | 666 | alternate |
| `.fTWO` | 1 | 982 | base form (not alternate) |
| `.fUNOWN_A` | 1 | 201 | alternate |
| `.fUNOWN_B` | 1 | 201 | alternate |
| `.fUNOWN_C` | 1 | 201 | alternate |
| `.fUNOWN_D` | 1 | 201 | alternate |
| `.fUNOWN_E` | 1 | 201 | alternate |
| `.fUNOWN_EXCLAMATION_POINT` | 1 | 201 | alternate |
| `.fUNOWN_F` | 1 | 201 | alternate |
| `.fUNOWN_G` | 1 | 201 | alternate |
| `.fUNOWN_H` | 1 | 201 | alternate |
| `.fUNOWN_I` | 1 | 201 | alternate |
| `.fUNOWN_J` | 1 | 201 | alternate |
| `.fUNOWN_K` | 1 | 201 | alternate |
| `.fUNOWN_L` | 1 | 201 | alternate |
| `.fUNOWN_M` | 1 | 201 | alternate |
| `.fUNOWN_N` | 1 | 201 | alternate |
| `.fUNOWN_O` | 1 | 201 | alternate |
| `.fUNOWN_P` | 1 | 201 | alternate |
| `.fUNOWN_QUESTION_MARK` | 1 | 201 | alternate |
| `.fUNOWN_R` | 1 | 201 | alternate |
| `.fUNOWN_S` | 1 | 201 | alternate |
| `.fUNOWN_T` | 1 | 201 | alternate |
| `.fUNOWN_U` | 1 | 201 | alternate |
| `.fUNOWN_V` | 1 | 201 | alternate |
| `.fUNOWN_W` | 1 | 201 | alternate |
| `.fUNOWN_X` | 1 | 201 | alternate |
| `.fUNOWN_Y` | 1 | 201 | alternate |
| `.fUNOWN_Z` | 1 | 201 | alternate |
| `.fVISOR_2026` | 1 | 25 | costume |
| `.fVS_2019` | 1 | 25 | costume |
| `.fWCS_2022` | 1 | 25 | costume |
| `.fWCS_2023` | 1 | 25 | costume |
| `.fWCS_2024` | 1 | 25 | costume |
| `.fWCS_2025` | 1 | 25 | costume |
| `.fWEST_SEA` | 2 | 422, 423 | base form (not alternate) |
| `.fWHITE` | 4 | 646, 669, 670, 671 | alternate |
| `.fWHITE_STRIPED` | 1 | 550 | alternate |
| `.fWILDAREA_2024` | 1 | 143 | costume |
| `.fWILDAREA_2025` | 1 | 760 | costume |
| `.fWINTER` | 2 | 585, 586 | alternate |
| `.fWINTER_2020` | 4 | 25, 225, 613, 614 | costume |
| `.fWINTER_2025` | 3 | 185, 737, 738 | costume |
| `.fWORMADAM_PLANT` | 1 | 413 | base form (not alternate) |
| `.fWORMADAM_SANDY` | 1 | 413 | alternate |
| `.fWORMADAM_TRASH` | 1 | 413 | alternate |
| `.fYELLOW` | 3 | 669, 670, 671 | alternate |
| `.g2 only` | 6 | 202, 214, 415, 449, 450, 521 | gender |

## Could not classify

None: every stored pid matched a rule.

## Placed only by the CSV tag column (review)

These `.f` tokens are not recognised as event outfits by pattern; they count as costumes only because the row is tagged `costume`.

None

## Dropped rows (blank debut)

`pm201.fUNOWN_Q`, `pm489`, `pm490`, `pm493`, `pm494`, `pm718`, `pm764`, `pm771`, `pm772`, `pm773`, `pm774`, `pm778`, `pm789`, `pm790`, `pm791`, `pm792`, `pm801`, `pm802`, `pm803`, `pm804`, `pm807`, `pm816`, `pm817`, `pm818`, `pm824`, `pm825`, `pm826`, `pm827`, `pm828`, `pm829`, `pm830`, `pm833`, `pm834`, `pm835`, `pm836`, `pm837`, `pm838`, `pm839`, `pm840`, `pm841`, `pm842`, `pm843`, `pm844`, `pm845`, `pm846`, `pm847`, `pm852`, `pm853`, `pm868`, `pm869`, `pm871`, `pm872`, `pm873`, `pm874`, `pm875`, `pm878`, `pm879`, `pm880`, `pm881`, `pm882`, `pm883`, `pm885`, `pm886`, `pm887`, `pm890`, `pm891`, `pm892`, `pm893`, `pm896`, `pm897`, `pm898`, `pm902`

