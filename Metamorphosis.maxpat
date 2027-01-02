{
	"patcher": {
		"fileversion": 1,
		"appversion": {
			"major": 7,
			"minor": 3,
			"revision": 4,
			"architecture": "x64",
			"modernui": 1
		},
		"rect": [
			40.0,
			60.0,
			1120.0,
			720.0
		],
		"openrect": [
			0.0,
			0.0,
			0.0,
			168.0
		],
		"bglocked": 0,
		"openinpresentation": 1,
		"default_fontsize": 10.0,
		"default_fontface": 0,
		"default_fontname": "Arial",
		"gridonopen": 1,
		"gridsize": [
			8.0,
			8.0
		],
		"gridsnaponopen": 1,
		"objectsnaponopen": 1,
		"statusbarvisible": 2,
		"toolbarvisible": 1,
		"lefttoolbarpinned": 0,
		"toptoolbarpinned": 0,
		"righttoolbarpinned": 0,
		"bottomtoolbarpinned": 0,
		"toolbars_unpinned_last_save": 0,
		"tallnewobj": 0,
		"boxanimatetime": 500,
		"enablehscroll": 1,
		"enablevscroll": 1,
		"devicewidth": 761.0,
		"description": "Metamorphosis — additive and phase-shifting arpeggiator (Philip Glass-inspired)",
		"digest": "",
		"tags": "",
		"style": "",
		"subpatcher_template": "",
		"title": "Metamorphosis",
		"is_mpe": 1,
		"boxes": [
			{
				"box": {
					"background": 1,
					"bgcolor": [
						0.0,
						0.0,
						0.0,
						0.0
					],
					"border": 0,
					"filename": "metamorphosis_hero.js",
					"id": "hero_ui",
					"ignoreclick": 1,
					"maxclass": "v8ui",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"parameter_enable": 0,
					"patching_rect": [
						40.0,
						160.0,
						228.0,
						152.0
					],
					"presentation": 1,
					"presentation_rect": [
						8.0,
						8.0,
						228.0,
						152.0
					]
				}
			},
			{
				"box": {
					"id": "midiin_obj",
					"maxclass": "newobj",
					"numinlets": 0,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						20.0,
						220.0,
						70.0,
						20.0
					],
					"text": "midiin"
				}
			},
			{
				"box": {
					"id": "engine_js",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 3,
					"outlettype": [
						"",
						"",
						""
					],
					"patching_rect": [
						120.0,
						220.0,
						200.0,
						20.0
					],
					"text": "js metamorphosis.js"
				}
			},
			{
				"box": {
					"id": "midiout_obj",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 0,
					"outlettype": [],
					"patching_rect": [
						360.0,
						220.0,
						70.0,
						20.0
					],
					"text": "midiout"
				}
			},
			{
				"box": {
					"id": "ui_visibility",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						120.0,
						300.0,
						90.0,
						20.0
					],
					"text": "thispatcher"
				}
			},
			{
				"box": {
					"id": "thisdev_obj",
					"maxclass": "newobj",
					"numinlets": 0,
					"numoutlets": 3,
					"outlettype": [
						"bang",
						"int",
						"int"
					],
					"patching_rect": [
						20.0,
						260.0,
						110.0,
						20.0
					],
					"text": "live.thisdevice"
				}
			},
			{
				"box": {
					"id": "livecolors_obj",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"bang"
					],
					"patching_rect": [
						150.0,
						260.0,
						90.0,
						20.0
					],
					"text": "live.colors"
				}
			},
			{
				"box": {
					"annotation": "Ustawia liczbę oktaw akordu wchodzących do drabiny: od 1 do 3. Większa wartość rozszerza zakres dostępnych nut i pozwala uzyskać szersze arpeggio.",
					"annotation_name": "Liczba oktaw drabiny",
					"appearance": 0,
					"id": "dial-1",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						30.0,
						360.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						8.0,
						55.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								2
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Octaves",
							"parameter_modmode": 0,
							"parameter_mmin": 1.0,
							"parameter_mmax": 3.0,
							"parameter_order": 0,
							"parameter_shortname": "Octaves",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_octaves",
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-2",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						160.0,
						454.0,
						110.0,
						20.0
					],
					"text": "prepend octaves"
				}
			},
			{
				"box": {
					"annotation": "Ustawia liczbę aktywnych stopni drabiny na początku procesu: od 1 do 12. Jeśli wartość jest mniejsza od Target, nuty są stopniowo dodawane, a jeśli większa — odejmowane.",
					"annotation_name": "Początkowa liczba nut",
					"appearance": 0,
					"id": "dial-3",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						106.0,
						360.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						323.0,
						8.0,
						55.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								2
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Start Notes",
							"parameter_modmode": 0,
							"parameter_mmin": 1.0,
							"parameter_mmax": 12.0,
							"parameter_order": 1,
							"parameter_shortname": "Start",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_startnotes",
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-4",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						440.0,
						502.0,
						110.0,
						20.0
					],
					"text": "prepend startnotes"
				}
			},
			{
				"box": {
					"annotation": "Ustawia końcową liczbę aktywnych stopni drabiny: od 1 do 12. Proces zmierza do niej o jeden stopień co Evolve Bars taktów; wartość mniejsza od Start oznacza odejmowanie nut.",
					"annotation_name": "Docelowa liczba nut",
					"appearance": 0,
					"id": "dial-5",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						182.0,
						360.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						398.0,
						8.0,
						55.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								6
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Target Notes",
							"parameter_modmode": 0,
							"parameter_mmin": 1.0,
							"parameter_mmax": 12.0,
							"parameter_order": 2,
							"parameter_shortname": "Target",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_targetnotes",
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-6",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						720.0,
						550.0,
						110.0,
						20.0
					],
					"text": "prepend targetnotes"
				}
			},
			{
				"box": {
					"annotation": "Określa, co ile taktów zmienia się liczba aktywnych nut: od 1 do 16. Wartość 1 oznacza zmianę co takt, a 2 — co dwa takty.",
					"annotation_name": "Tempo zmian drabiny",
					"appearance": 0,
					"id": "dial-7",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						258.0,
						360.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						473.0,
						8.0,
						55.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								2
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Evolve Bars",
							"parameter_modmode": 0,
							"parameter_mmin": 1.0,
							"parameter_mmax": 16.0,
							"parameter_order": 3,
							"parameter_shortname": "Evolve",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_evolvebars",
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-8",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						1000.0,
						598.0,
						110.0,
						20.0
					],
					"text": "prepend evolvebars"
				}
			},
			{
				"box": {
					"annotation": "Ustawia, co ile taktów głos B przesuwa offset o wartość Drift Steps: od 0 do 16. Wartość 0 wyłącza dryf fazy, a 1 przesuwa głos B co takt.",
					"annotation_name": "Interwał dryfu fazy",
					"appearance": 0,
					"id": "dial-9",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						334.0,
						360.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						548.0,
						8.0,
						55.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								4
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Drift Bars",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 16.0,
							"parameter_order": 4,
							"parameter_shortname": "Drift Bars",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_driftbars",
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-10",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						160.0,
						646.0,
						110.0,
						20.0
					],
					"text": "prepend driftbars"
				}
			},
			{
				"box": {
					"annotation": "Określa, o ile kroków wzorca głos B przesuwa się przy każdym dryfie: od 1 do 8. Większa wartość mocniej rozsuwa głosy A i B.",
					"annotation_name": "Krok dryfu fazy",
					"appearance": 0,
					"id": "dial-11",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						410.0,
						360.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						623.0,
						8.0,
						55.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								1
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Drift Steps",
							"parameter_modmode": 0,
							"parameter_mmin": 1.0,
							"parameter_mmax": 8.0,
							"parameter_order": 5,
							"parameter_shortname": "Drift Steps",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_driftsteps",
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-12",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						440.0,
						694.0,
						110.0,
						20.0
					],
					"text": "prepend driftsteps"
				}
			},
			{
				"box": {
					"annotation": "Włącza lub wyłącza głos A. Wyłączenie natychmiast zwalnia jego brzmiące nuty, a ustawienia głosu pozostają zapamiętane.",
					"annotation_name": "Głos A",
					"appearance": 0,
					"id": "toggle-13",
					"maxclass": "live.toggle",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"parameter_enable": 1,
					"patching_rect": [
						486.0,
						360.0,
						22.0,
						22.0
					],
					"presentation": 1,
					"presentation_rect": [
						273.0,
						76.0,
						22.0,
						22.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								1
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "A On",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 1.0,
							"parameter_order": 6,
							"parameter_shortname": "A On",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Off",
								"On"
							]
						},
						"bgoncolor": {
							"expression": "themecolor.live_lcd_control_fg"
						},
						"activebgoncolor": {
							"expression": "themecolor.live_lcd_control_fg"
						}
					},
					"varname": "param_aon",
					"bgoncolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"activebgoncolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-14",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						720.0,
						742.0,
						110.0,
						20.0
					],
					"text": "prepend aon"
				}
			},
			{
				"box": {
					"annotation": "Wybiera podstawową długość kroku głosu A: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny — prosty, triolowy lub z kropką — ustawia sąsiedni przełącznik A Rate Mode.",
					"annotation_name": "Długość kroku głosu A",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 10.0,
					"id": "menu-15",
					"maxclass": "live.menu",
					"numinlets": 1,
					"numoutlets": 3,
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						562.0,
						360.0,
						52.0,
						20.0
					],
					"presentation": 1,
					"presentation_rect": [
						310.0,
						77.0,
						52.0,
						20.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								2
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "A Rate",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 4.0,
							"parameter_order": 7,
							"parameter_shortname": "A Rate",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"1/32",
								"1/16",
								"1/8",
								"1/4",
								"1/2"
							]
						},
						"tricolor": {
							"expression": "themecolor.live_lcd_control_fg"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_control_fg"
						}
					},
					"varname": "param_arate",
					"tricolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"focusbordercolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-16",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						1000.0,
						790.0,
						110.0,
						20.0
					],
					"text": "prepend arate"
				}
			},
			{
				"box": {
					"annotation": "Wybiera wariant rytmiczny podstawowej długości kroku głosu A: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Na przykład 1/8 z trybem Triplet daje 1/8T.",
					"annotation_name": "Tryb długości kroku głosu A",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 8.0,
					"id": "tab-17",
					"maxclass": "live.tab",
					"mode": 0,
					"multiline": 0,
					"num_lines_patching": 1,
					"num_lines_presentation": 1,
					"numinlets": 1,
					"numoutlets": 3,
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						160.0,
						424.0,
						108.0,
						20.0
					],
					"presentation": 1,
					"presentation_rect": [
						377.0,
						77.0,
						108.0,
						20.0
					],
					"rounded": 2.0,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "A Rate Mode",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 2.0,
							"parameter_order": 8,
							"parameter_shortname": "A Rate Mode",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Straight",
								"Triplet",
								"Dotted"
							]
						},
						"bgoncolor": {
							"expression": "themecolor.live_lcd_control_fg"
						},
						"activebgoncolor": {
							"expression": "themecolor.live_lcd_control_fg"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_control_fg"
						},
						"textoncolor": {
							"expression": "themecolor.live_lcd_bg"
						}
					},
					"spacing_x": 0.0,
					"spacing_y": 0.0,
					"varname": "param_aratemode",
					"bgoncolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"activebgoncolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"focusbordercolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"textoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-18",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						160.0,
						838.0,
						110.0,
						20.0
					],
					"text": "prepend aratemode"
				}
			},
			{
				"box": {
					"annotation": "Wybiera kształt konturu głosu A: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Trill, Wave, Rock, Pedal i Fifth skupiają się na wybranych stopniach, a Block gra naprzemiennie dolną parę i górny blok (do 3 nut).",
					"annotation_name": "Kształt konturu głosu A",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 10.0,
					"id": "menu-19",
					"maxclass": "live.menu",
					"numinlets": 1,
					"numoutlets": 3,
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						714.0,
						360.0,
						64.0,
						20.0
					],
					"presentation": 1,
					"presentation_rect": [
						500.0,
						77.0,
						64.0,
						20.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "A Shape",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 11.0,
							"parameter_order": 9,
							"parameter_shortname": "A Shape",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Up",
								"Down",
								"UpDown",
								"DownUp",
								"OutIn",
								"InOut",
								"Trill",
								"Wave",
								"Rock",
								"Pedal",
								"Fifth",
								"Block"
							]
						},
						"tricolor": {
							"expression": "themecolor.live_lcd_control_fg"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_control_fg"
						}
					},
					"varname": "param_ashape",
					"tricolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"focusbordercolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-20",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						440.0,
						886.0,
						110.0,
						20.0
					],
					"text": "prepend ashape"
				}
			},
			{
				"box": {
					"annotation": "Przesuwa początek wzorca głosu A o wybraną liczbę kroków: od -8 do +8. Wartość 0 zaczyna kontur od pierwszego kroku, wartości dodatnie przesuwają go w przód, a ujemne w tył.",
					"annotation_name": "Przesunięcie wzorca głosu A",
					"appearance": 0,
					"id": "dial-21",
					"maxclass": "live.dial",
					"needlemode": 2,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						30.0,
						424.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						579.0,
						60.0,
						48.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "A Offset",
							"parameter_modmode": 0,
							"parameter_mmin": -8.0,
							"parameter_mmax": 8.0,
							"parameter_order": 10,
							"parameter_shortname": "Offset",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_lcd_control_fg"
						},
						"activedialcolor": {
							"expression": "themecolor.live_lcd_control_fg"
						}
					},
					"varname": "param_aoffset",
					"dialcolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"activedialcolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-22",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						720.0,
						454.0,
						110.0,
						20.0
					],
					"text": "prepend aoffset"
				}
			},
			{
				"box": {
					"annotation": "Ustawia długość nut głosu A jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).",
					"annotation_name": "Długość nut głosu A",
					"appearance": 0,
					"id": "dial-23",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						106.0,
						424.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						642.0,
						60.0,
						48.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								70
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "A Gate",
							"parameter_modmode": 0,
							"parameter_mmin": 5.0,
							"parameter_mmax": 200.0,
							"parameter_order": 11,
							"parameter_shortname": "Gate",
							"parameter_type": 1,
							"parameter_unitstyle": 5.0
						},
						"dialcolor": {
							"expression": "themecolor.live_lcd_control_fg"
						},
						"activedialcolor": {
							"expression": "themecolor.live_lcd_control_fg"
						}
					},
					"varname": "param_agate",
					"dialcolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"activedialcolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-24",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						1000.0,
						502.0,
						110.0,
						20.0
					],
					"text": "prepend agate"
				}
			},
			{
				"box": {
					"annotation": "Przesuwa głos A w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.",
					"annotation_name": "Transpozycja oktawowa głosu A",
					"appearance": 0,
					"id": "dial-25",
					"maxclass": "live.dial",
					"needlemode": 2,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						182.0,
						424.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						705.0,
						60.0,
						48.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "A Octave",
							"parameter_modmode": 0,
							"parameter_mmin": -2.0,
							"parameter_mmax": 2.0,
							"parameter_order": 12,
							"parameter_shortname": "Octave",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_lcd_control_fg"
						},
						"activedialcolor": {
							"expression": "themecolor.live_lcd_control_fg"
						}
					},
					"varname": "param_aoct",
					"dialcolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"activedialcolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-26",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						160.0,
						550.0,
						110.0,
						20.0
					],
					"text": "prepend aoct"
				}
			},
			{
				"box": {
					"annotation": "Włącza lub wyłącza głos B, czyli głos fazowy. Wyłączenie natychmiast zwalnia jego nuty, a ustawienia głosu pozostają zapamiętane.",
					"annotation_name": "Głos B",
					"appearance": 0,
					"id": "toggle-27",
					"maxclass": "live.toggle",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"parameter_enable": 1,
					"patching_rect": [
						258.0,
						424.0,
						22.0,
						22.0
					],
					"presentation": 1,
					"presentation_rect": [
						273.0,
						128.0,
						22.0,
						22.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								1
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "B On",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 1.0,
							"parameter_order": 13,
							"parameter_shortname": "B On",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Off",
								"On"
							]
						},
						"bgoncolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						},
						"activebgoncolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						}
					},
					"varname": "param_bon",
					"bgoncolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"activebgoncolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-28",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						440.0,
						598.0,
						110.0,
						20.0
					],
					"text": "prepend bon"
				}
			},
			{
				"box": {
					"annotation": "Wybiera podstawową długość kroku głosu B: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny ustawia sąsiedni przełącznik B Rate Mode, niezależnie od głosu A.",
					"annotation_name": "Długość kroku głosu B",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 10.0,
					"id": "menu-29",
					"maxclass": "live.menu",
					"numinlets": 1,
					"numoutlets": 3,
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						334.0,
						424.0,
						52.0,
						20.0
					],
					"presentation": 1,
					"presentation_rect": [
						310.0,
						129.0,
						52.0,
						20.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								1
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "B Rate",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 4.0,
							"parameter_order": 14,
							"parameter_shortname": "B Rate",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"1/32",
								"1/16",
								"1/8",
								"1/4",
								"1/2"
							]
						},
						"tricolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						}
					},
					"varname": "param_brate",
					"tricolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"focusbordercolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-30",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						720.0,
						646.0,
						110.0,
						20.0
					],
					"text": "prepend brate"
				}
			},
			{
				"box": {
					"annotation": "Wybiera wariant rytmiczny podstawowej długości kroku głosu B: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Różne tryby głosów A i B tworzą polirytmię.",
					"annotation_name": "Tryb długości kroku głosu B",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 8.0,
					"id": "tab-31",
					"maxclass": "live.tab",
					"mode": 0,
					"multiline": 0,
					"num_lines_patching": 1,
					"num_lines_presentation": 1,
					"numinlets": 1,
					"numoutlets": 3,
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						160.0,
						488.0,
						108.0,
						20.0
					],
					"presentation": 1,
					"presentation_rect": [
						377.0,
						129.0,
						108.0,
						20.0
					],
					"rounded": 2.0,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "B Rate Mode",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 2.0,
							"parameter_order": 15,
							"parameter_shortname": "B Rate Mode",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Straight",
								"Triplet",
								"Dotted"
							]
						},
						"bgoncolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						},
						"activebgoncolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						},
						"textoncolor": {
							"expression": "themecolor.live_lcd_bg"
						}
					},
					"spacing_x": 0.0,
					"spacing_y": 0.0,
					"varname": "param_bratemode",
					"bgoncolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"activebgoncolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"focusbordercolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"textoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-32",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						1000.0,
						694.0,
						110.0,
						20.0
					],
					"text": "prepend bratemode"
				}
			},
			{
				"box": {
					"annotation": "Wybiera kształt konturu głosu B: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Kształt działa na tej samej drabinie co głos A, ale z własnym offsetem; Block może grać kilka nut w jednym kroku.",
					"annotation_name": "Kształt konturu głosu B",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 10.0,
					"id": "menu-33",
					"maxclass": "live.menu",
					"numinlets": 1,
					"numoutlets": 3,
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						486.0,
						424.0,
						64.0,
						20.0
					],
					"presentation": 1,
					"presentation_rect": [
						500.0,
						129.0,
						64.0,
						20.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								2
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "B Shape",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 11.0,
							"parameter_order": 16,
							"parameter_shortname": "B Shape",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Up",
								"Down",
								"UpDown",
								"DownUp",
								"OutIn",
								"InOut",
								"Trill",
								"Wave",
								"Rock",
								"Pedal",
								"Fifth",
								"Block"
							]
						},
						"tricolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						}
					},
					"varname": "param_bshape",
					"tricolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"focusbordercolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-34",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						160.0,
						742.0,
						110.0,
						20.0
					],
					"text": "prepend bshape"
				}
			},
			{
				"box": {
					"annotation": "Ustawia początkowe przesunięcie wzorca głosu B w krokach: od -8 do +8. Do tej wartości co Drift Bars taktów dodawany jest dryf fazy.",
					"annotation_name": "Początkowe przesunięcie głosu B",
					"appearance": 0,
					"id": "dial-35",
					"maxclass": "live.dial",
					"needlemode": 2,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						562.0,
						424.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						579.0,
						112.0,
						48.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "B Offset",
							"parameter_modmode": 0,
							"parameter_mmin": -8.0,
							"parameter_mmax": 8.0,
							"parameter_order": 17,
							"parameter_shortname": "Offset",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						},
						"activedialcolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						}
					},
					"varname": "param_boffset",
					"dialcolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"activedialcolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-36",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						440.0,
						790.0,
						110.0,
						20.0
					],
					"text": "prepend boffset"
				}
			},
			{
				"box": {
					"annotation": "Ustawia długość nut głosu B jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).",
					"annotation_name": "Długość nut głosu B",
					"appearance": 0,
					"id": "dial-37",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						638.0,
						424.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						642.0,
						112.0,
						48.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								55
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "B Gate",
							"parameter_modmode": 0,
							"parameter_mmin": 5.0,
							"parameter_mmax": 200.0,
							"parameter_order": 18,
							"parameter_shortname": "Gate",
							"parameter_type": 1,
							"parameter_unitstyle": 5.0
						},
						"dialcolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						},
						"activedialcolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						}
					},
					"varname": "param_bgate",
					"dialcolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"activedialcolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-38",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						720.0,
						838.0,
						110.0,
						20.0
					],
					"text": "prepend bgate"
				}
			},
			{
				"box": {
					"annotation": "Przesuwa głos B w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.",
					"annotation_name": "Transpozycja oktawowa głosu B",
					"appearance": 0,
					"id": "dial-39",
					"maxclass": "live.dial",
					"needlemode": 2,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						714.0,
						424.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						705.0,
						112.0,
						48.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "B Octave",
							"parameter_modmode": 0,
							"parameter_mmin": -2.0,
							"parameter_mmax": 2.0,
							"parameter_order": 19,
							"parameter_shortname": "Octave",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						},
						"activedialcolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						}
					},
					"varname": "param_boct",
					"dialcolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"activedialcolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-40",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						1000.0,
						886.0,
						110.0,
						20.0
					],
					"text": "prepend boct"
				}
			},
			{
				"box": {
					"annotation": "Ustawia podstawowe velocity generowanych nut: od 1 do 127. Do tej wartości dodawany jest Accent, gdy nuta wypada na pierwszym stopniu drabiny.",
					"annotation_name": "Bazowe velocity nut",
					"appearance": 0,
					"id": "dial-41",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						30.0,
						488.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						698.0,
						8.0,
						55.0,
						47.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								96
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Velocity",
							"parameter_modmode": 0,
							"parameter_mmin": 1.0,
							"parameter_mmax": 127.0,
							"parameter_order": 20,
							"parameter_shortname": "Velocity",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_velocity",
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-42",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						160.0,
						454.0,
						110.0,
						20.0
					],
					"text": "prepend velocity"
				}
			},
			{
				"box": {
					"annotation": "Ustawia wartość dodawaną do velocity, gdy grany jest pierwszy stopień drabiny: od 0 do 40. Wartość 0 wyłącza akcentowanie.",
					"annotation_name": "Akcent pierwszego stopnia",
					"appearance": 0,
					"id": "dial-43",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						106.0,
						488.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						697.0,
						94.0,
						56.0,
						58.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								12
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Accent",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 40.0,
							"parameter_order": 21,
							"parameter_shortname": "Accent",
							"parameter_type": 1,
							"parameter_unitstyle": 0.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_accent",
					"hidden": 1,
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-44",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						440.0,
						502.0,
						110.0,
						20.0
					],
					"text": "prepend accent"
				}
			},
			{
				"box": {
					"annotation": "Włącza podtrzymanie: po puszczeniu klawiszy arpeggio gra dalej zapamiętany akord. Kolejny klawisz po puszczeniu wszystkich nut zastępuje akord, a gdy trzymasz jakiś klawisz, nowe nuty dodają się, a powtórzone usuwają.",
					"annotation_name": "Podtrzymanie akordu",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "param_hold",
					"maxclass": "live.text",
					"mode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						""
					],
					"parameter_enable": 1,
					"patching_rect": [
						182.0,
						488.0,
						56.0,
						22.0
					],
					"presentation": 1,
					"presentation_rect": [
						697.0,
						30.0,
						56.0,
						22.0
					],
					"rounded": 2.0,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Hold",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 1.0,
							"parameter_order": 22,
							"parameter_shortname": "Hold",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Off",
								"On"
							]
						},
						"bgcolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"activebgcolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"bgoncolor": {
							"expression": "themecolor.live_lcd_title"
						},
						"activebgoncolor": {
							"expression": "themecolor.live_lcd_title"
						},
						"bordercolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_title"
						},
						"textcolor": {
							"expression": "themecolor.live_lcd_title"
						},
						"activetextcolor": {
							"expression": "themecolor.live_lcd_title"
						},
						"textoffcolor": {
							"expression": "themecolor.live_lcd_title"
						},
						"activetextoncolor": {
							"expression": "themecolor.live_lcd_bg"
						}
					},
					"text": "Hold",
					"texton": "Hold",
					"varname": "param_hold",
					"hidden": 1,
					"bgcolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"activebgcolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"bgoncolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"activebgoncolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"bordercolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"focusbordercolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"activetextcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textoffcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"activetextoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-45",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						580.0,
						526.0,
						110.0,
						20.0
					],
					"text": "prepend hold"
				}
			},
			{
				"box": {
					"annotation": "Wybiera szablon rytmiczny z biblioteki Grooves From Mars albo Off. Szablon przesuwa czasy nut i może modyfikować velocity; działa globalnie na oba głosy.",
					"annotation_name": "Wybór szablonu groove'u",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 10.0,
					"id": "menu-46",
					"maxclass": "live.menu",
					"numinlets": 1,
					"numoutlets": 3,
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						258.0,
						488.0,
						284.0,
						22.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						30.0,
						284.0,
						22.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Groove",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 36.0,
							"parameter_order": 23,
							"parameter_shortname": "Groove",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Off",
								"MPC-1 16 Human",
								"RZ-1 16 Straight",
								"909 16 Shuffle 3",
								"909 16 Shuffle 5",
								"MPC3000 16 Swing 54",
								"MPC3000 16 Swing 60",
								"MPC3000 16 Swing 66",
								"SP 1200 16 Swing 58",
								"SP 1200 16 Swing 67",
								"LinnDrum 16 Swing C",
								"LinnDrum 16 Swing E",
								"R8 16 Swing 02",
								"Digitakt 16 Swing 70",
								"Tempest 16 Swing 66",
								"LinnDrum 8 Swing B",
								"LinnDrum 8 Swing D",
								"LinnDrum 8 Swing F",
								"Drumulator 8 Swing 67",
								"MPC3000 16T",
								"MPC3000 8T",
								"R8 16T",
								"R8 8T Swing 02",
								"909 16T",
								"R8 4ths 16 10",
								"R8 4ths 16 13",
								"R8 4ths 16 17",
								"R8 8ths 16 02",
								"R8 12ths 8T 01",
								"LinnDrum Swing B 16+32T",
								"LinnDrum 8T + Swing B",
								"CR-78 16 Vel 01",
								"CR-78 16 Vel 03",
								"CR-78 16 Vel 06",
								"CR-78 16 Vel 09",
								"CR-78 16 Vel 12",
								"CR-78 16 Vel 14"
							]
						},
						"tricolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_groove",
					"hidden": 1,
					"tricolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"focusbordercolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-47",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						860.0,
						574.0,
						110.0,
						20.0
					],
					"text": "prepend groove"
				}
			},
			{
				"box": {
					"annotation": "Skaluje odchyłki czasowe, random i velocity z szablonu: 0% wyłącza efekt, 100% gra go w pełni, a wartości do 200% mocniej przesuwają nuty.",
					"annotation_name": "Siła groove'u",
					"appearance": 0,
					"id": "dial-48",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						334.0,
						488.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						94.0,
						56.0,
						58.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								100
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Groove Amount",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 200.0,
							"parameter_order": 24,
							"parameter_shortname": "Amount",
							"parameter_type": 1,
							"parameter_unitstyle": 5.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_grooveamount",
					"hidden": 1,
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-49",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						20.0,
						622.0,
						110.0,
						20.0
					],
					"text": "prepend grooveamount"
				}
			},
			{
				"box": {
					"annotation": "Ściąga nuty do najbliższego slotu siatki Base, zanim zadziała szablon: 0% zostawia oryginalny rytm, a 100% całkowicie kwantyzuje do wybranej siatki.",
					"annotation_name": "Kwantyzacja przed groove'em",
					"appearance": 0,
					"id": "dial-50",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						410.0,
						488.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						360.0,
						94.0,
						56.0,
						58.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Groove Quantize",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 100.0,
							"parameter_order": 25,
							"parameter_shortname": "Quantize",
							"parameter_type": 1,
							"parameter_unitstyle": 5.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_groovequantize",
					"hidden": 1,
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-51",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						300.0,
						670.0,
						110.0,
						20.0
					],
					"text": "prepend groovequantize"
				}
			},
			{
				"box": {
					"annotation": "Określa, jak mocno profil velocity szablonu zmienia głośność nut: wartości dodatnie wzmacniają akcenty, ujemne je odwracają, a 0% wyłącza wpływ.",
					"annotation_name": "Wpływ velocity szablonu",
					"appearance": 0,
					"id": "dial-52",
					"maxclass": "live.dial",
					"needlemode": 2,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						486.0,
						488.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						472.0,
						94.0,
						56.0,
						58.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Groove Velocity",
							"parameter_modmode": 0,
							"parameter_mmin": -100.0,
							"parameter_mmax": 100.0,
							"parameter_order": 26,
							"parameter_shortname": "Velocity",
							"parameter_type": 1,
							"parameter_unitstyle": 5.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_groovevelocity",
					"hidden": 1,
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-53",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						580.0,
						718.0,
						110.0,
						20.0
					],
					"text": "prepend groovevelocity"
				}
			},
			{
				"box": {
					"annotation": "Dodaje deterministyczne losowe odchylenie czasowe każdemu krokowi, do połowy kroku Base przy 100%. Wartość 0% gra idealnie równo, a podgląd zgadza się z playbackiem.",
					"annotation_name": "Humanizacja rytmu",
					"appearance": 0,
					"id": "dial-54",
					"maxclass": "live.dial",
					"needlemode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						562.0,
						488.0,
						48.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						584.0,
						94.0,
						56.0,
						58.0
					],
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Groove Random",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 100.0,
							"parameter_order": 27,
							"parameter_shortname": "Random",
							"parameter_type": 1,
							"parameter_unitstyle": 5.0
						},
						"dialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activedialcolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						}
					},
					"varname": "param_grooverandom",
					"hidden": 1,
					"dialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activedialcolor": [
						0.42,
						0.42,
						0.42,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-55",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						860.0,
						766.0,
						110.0,
						20.0
					],
					"text": "prepend grooverandom"
				}
			},
			{
				"box": {
					"annotation": "Wybiera siatkę, względem której liczony jest szablon i kwantyzacja: Auto używa naturalnej siatki szablonu (1/8 lub 1/16), a pozostałe opcje wymuszają 1/4, 1/8, 1/16 lub 1/32.",
					"annotation_name": "Siatka odniesienia groove'u",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 8.0,
					"id": "tab-56",
					"maxclass": "live.tab",
					"mode": 0,
					"multiline": 0,
					"num_lines_patching": 1,
					"num_lines_presentation": 1,
					"numinlets": 1,
					"numoutlets": 3,
					"outlettype": [
						"",
						"",
						"float"
					],
					"parameter_enable": 1,
					"patching_rect": [
						30.0,
						616.0,
						135.0,
						22.0
					],
					"presentation": 1,
					"presentation_rect": [
						547.0,
						30.0,
						135.0,
						22.0
					],
					"rounded": 2.0,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_initial": [
								0
							],
							"parameter_initial_enable": 1,
							"parameter_longname": "Groove Base",
							"parameter_modmode": 0,
							"parameter_mmin": 0.0,
							"parameter_mmax": 4.0,
							"parameter_order": 28,
							"parameter_shortname": "Base",
							"parameter_type": 2,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Auto",
								"1/4",
								"1/8",
								"1/16",
								"1/32"
							]
						},
						"bgoncolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"activebgoncolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_control_fg_off_zombie"
						},
						"textoncolor": {
							"expression": "themecolor.live_lcd_bg"
						}
					},
					"spacing_x": 0.0,
					"spacing_y": 0.0,
					"varname": "param_groovebase",
					"hidden": 1,
					"bgoncolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"activebgoncolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"focusbordercolor": [
						0.42,
						0.42,
						0.42,
						1.0
					],
					"textoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "obj-57",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						20.0,
						814.0,
						110.0,
						20.0
					],
					"text": "prepend groovebase"
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small Bold",
					"fontsize": 11.0,
					"id": "cap_a_on",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						248.0,
						580.0,
						10.0,
						16.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						79.0,
						10.0,
						16.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "A",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_a_on"
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "cap_a_rate",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						310.0,
						600.0,
						52.0,
						14.0
					],
					"presentation": 1,
					"presentation_rect": [
						310.0,
						61.0,
						52.0,
						14.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "Rate",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_a_rate"
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "cap_a_mode",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						377.0,
						620.0,
						108.0,
						14.0
					],
					"presentation": 1,
					"presentation_rect": [
						377.0,
						61.0,
						108.0,
						14.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "Mode",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_a_mode"
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "cap_a_shape",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						500.0,
						640.0,
						64.0,
						14.0
					],
					"presentation": 1,
					"presentation_rect": [
						500.0,
						61.0,
						64.0,
						14.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "Shape",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_a_shape"
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small Bold",
					"fontsize": 11.0,
					"id": "cap_b_on",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						248.0,
						660.0,
						10.0,
						16.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						131.0,
						10.0,
						16.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "B",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_b_on"
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "cap_b_rate",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						310.0,
						680.0,
						52.0,
						14.0
					],
					"presentation": 1,
					"presentation_rect": [
						310.0,
						113.0,
						52.0,
						14.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "Rate",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_b_rate"
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "cap_b_mode",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						377.0,
						700.0,
						108.0,
						14.0
					],
					"presentation": 1,
					"presentation_rect": [
						377.0,
						113.0,
						108.0,
						14.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "Mode",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_b_mode"
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "cap_b_shape",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						500.0,
						480.0,
						64.0,
						14.0
					],
					"presentation": 1,
					"presentation_rect": [
						500.0,
						113.0,
						64.0,
						14.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "Shape",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_b_shape"
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "cap_groove",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						248.0,
						500.0,
						284.0,
						15.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						12.0,
						284.0,
						15.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "Groove",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_groove",
					"hidden": 1
				}
			},
			{
				"box": {
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "cap_groove_base",
					"maxclass": "live.comment",
					"numinlets": 0,
					"numoutlets": 0,
					"patching_rect": [
						547.0,
						520.0,
						135.0,
						14.0
					],
					"presentation": 1,
					"presentation_rect": [
						547.0,
						12.0,
						135.0,
						14.0
					],
					"saved_attribute_attributes": {
						"textcolor": {
							"expression": "themecolor.live_control_fg"
						}
					},
					"suppressinlet": 1,
					"text": "Base",
					"textcolor": [
						0.71,
						0.71,
						0.71,
						1.0
					],
					"textjustification": 0,
					"varname": "cap_groove_base",
					"hidden": 1
				}
			},
			{
				"box": {
					"border": 1.0,
					"id": "sep_process_voice_a",
					"ignoreclick": 1,
					"justification": 1,
					"linecolor": [
						0.3,
						0.3,
						0.3,
						1.0
					],
					"maxclass": "live.line",
					"numinlets": 1,
					"numoutlets": 0,
					"orientation": 1,
					"patching_rect": [
						248.0,
						572.0,
						505.0,
						1.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						57.0,
						505.0,
						1.0
					],
					"saved_attribute_attributes": {
						"linecolor": {
							"expression": "themecolor.live_surface_frame"
						}
					},
					"varname": "sep_process_voice_a"
				}
			},
			{
				"box": {
					"border": 1.0,
					"id": "sep_voice_a_b",
					"ignoreclick": 1,
					"justification": 1,
					"linecolor": [
						0.3,
						0.3,
						0.3,
						1.0
					],
					"maxclass": "live.line",
					"numinlets": 1,
					"numoutlets": 0,
					"orientation": 1,
					"patching_rect": [
						248.0,
						572.0,
						505.0,
						1.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						109.0,
						505.0,
						1.0
					],
					"saved_attribute_attributes": {
						"linecolor": {
							"expression": "themecolor.live_surface_frame"
						}
					},
					"varname": "sep_voice_a_b"
				}
			},
			{
				"box": {
					"border": 1.0,
					"id": "sep_below_voice_b",
					"ignoreclick": 1,
					"justification": 1,
					"linecolor": [
						0.3,
						0.3,
						0.3,
						1.0
					],
					"maxclass": "live.line",
					"numinlets": 1,
					"numoutlets": 0,
					"orientation": 1,
					"patching_rect": [
						248.0,
						572.0,
						505.0,
						1.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						161.0,
						505.0,
						1.0
					],
					"saved_attribute_attributes": {
						"linecolor": {
							"expression": "themecolor.live_surface_frame"
						}
					},
					"varname": "sep_below_voice_b"
				}
			},
			{
				"box": {
					"border": 1.0,
					"id": "sep_process_output",
					"ignoreclick": 1,
					"justification": 1,
					"linecolor": [
						0.3,
						0.3,
						0.3,
						1.0
					],
					"maxclass": "live.line",
					"numinlets": 1,
					"numoutlets": 0,
					"orientation": 0,
					"patching_rect": [
						678.0,
						572.0,
						20.0,
						47.0
					],
					"presentation": 1,
					"presentation_rect": [
						678.0,
						8.0,
						20.0,
						47.0
					],
					"saved_attribute_attributes": {
						"linecolor": {
							"expression": "themecolor.live_surface_frame"
						}
					},
					"varname": "sep_process_output"
				}
			},
			{
				"box": {
					"border": 2.0,
					"id": "bar_voice_a",
					"ignoreclick": 1,
					"justification": 1,
					"linecolor": [
						1.0,
						0.678431,
						0.337255,
						1.0
					],
					"maxclass": "live.line",
					"numinlets": 1,
					"numoutlets": 0,
					"orientation": 0,
					"patching_rect": [
						241.0,
						572.0,
						2.0,
						45.0
					],
					"presentation": 1,
					"presentation_rect": [
						241.0,
						61.0,
						2.0,
						45.0
					],
					"saved_attribute_attributes": {
						"linecolor": {
							"expression": "themecolor.live_lcd_control_fg"
						}
					},
					"varname": "bar_voice_a"
				}
			},
			{
				"box": {
					"border": 2.0,
					"id": "bar_voice_b",
					"ignoreclick": 1,
					"justification": 1,
					"linecolor": [
						0.011765,
						0.764706,
						0.835294,
						1.0
					],
					"maxclass": "live.line",
					"numinlets": 1,
					"numoutlets": 0,
					"orientation": 0,
					"patching_rect": [
						241.0,
						572.0,
						2.0,
						45.0
					],
					"presentation": 1,
					"presentation_rect": [
						241.0,
						113.0,
						2.0,
						45.0
					],
					"saved_attribute_attributes": {
						"linecolor": {
							"expression": "themecolor.live_lcd_control_fg_alt"
						}
					},
					"varname": "bar_voice_b"
				}
			},
			{
				"box": {
					"border": 1.0,
					"id": "sep_playstyle_mid",
					"ignoreclick": 1,
					"justification": 1,
					"linecolor": [
						0.3,
						0.3,
						0.3,
						1.0
					],
					"maxclass": "live.line",
					"numinlets": 1,
					"numoutlets": 0,
					"orientation": 1,
					"patching_rect": [
						248.0,
						572.0,
						505.0,
						1.0
					],
					"presentation": 1,
					"presentation_rect": [
						248.0,
						70.0,
						505.0,
						1.0
					],
					"saved_attribute_attributes": {
						"linecolor": {
							"expression": "themecolor.live_surface_frame"
						}
					},
					"varname": "sep_playstyle_mid",
					"hidden": 1
				}
			},
			{
				"box": {
					"annotation": "Przełącza panel na przebieg generowanych nut w czasie: historię i podgląd kroków głosów A i B, wysokości i długości nut, aktywne stopnie procesu oraz offset głosu B wraz z dryfem.",
					"annotation_name": "Widok przebiegu",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "view_pattern",
					"maxclass": "live.text",
					"mode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						""
					],
					"parameter_enable": 1,
					"patching_rect": [
						510.0,
						500.0,
						56.0,
						18.0
					],
					"presentation": 1,
					"presentation_rect": [
						16.0,
						14.0,
						58.0,
						18.0
					],
					"rounded": 0.0,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "View Pattern",
							"parameter_shortname": "Pattern",
							"parameter_type": 2,
							"parameter_mmin": 0.0,
							"parameter_mmax": 1.0,
							"parameter_initial_enable": 1,
							"parameter_initial": [
								1
							],
							"parameter_order": 29,
							"parameter_modmode": 0,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Off",
								"On"
							],
							"parameter_invisible": 1
						},
						"bgcolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"activebgcolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"bgoncolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"activebgoncolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"bordercolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"textcolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"activetextcolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"textoffcolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"activetextoncolor": {
							"expression": "themecolor.live_lcd_title"
						}
					},
					"text": "Pattern",
					"texton": "Pattern",
					"varname": "view_pattern",
					"bgcolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"activebgcolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"bgoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"activebgoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"bordercolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"focusbordercolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"textcolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"activetextcolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"textoffcolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"activetextoncolor": [
						0.71,
						0.71,
						0.71,
						1.0
					]
				}
			},
			{
				"box": {
					"annotation": "Przełącza panel na drabinę akordu z aktywnymi stopniami i znacznikami ostatnio zagranych nut głosów A i B.",
					"annotation_name": "Widok drabiny",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "view_ladder",
					"maxclass": "live.text",
					"mode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						""
					],
					"parameter_enable": 1,
					"patching_rect": [
						510.0,
						500.0,
						56.0,
						18.0
					],
					"presentation": 1,
					"presentation_rect": [
						80.0,
						14.0,
						54.0,
						18.0
					],
					"rounded": 0.0,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "View Ladder",
							"parameter_shortname": "Ladder",
							"parameter_type": 2,
							"parameter_mmin": 0.0,
							"parameter_mmax": 1.0,
							"parameter_initial_enable": 1,
							"parameter_initial": [
								0
							],
							"parameter_order": 30,
							"parameter_modmode": 0,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Off",
								"On"
							],
							"parameter_invisible": 1
						},
						"bgcolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"activebgcolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"bgoncolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"activebgoncolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"bordercolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"textcolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"activetextcolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"textoffcolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"activetextoncolor": {
							"expression": "themecolor.live_lcd_title"
						}
					},
					"text": "Ladder",
					"texton": "Ladder",
					"varname": "view_ladder",
					"bgcolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"activebgcolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"bgoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"activebgoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"bordercolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"focusbordercolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"textcolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"activetextcolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"textoffcolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"activetextoncolor": [
						0.71,
						0.71,
						0.71,
						1.0
					]
				}
			},
			{
				"box": {
					"annotation": "Przełącza panel na kontrolki stylu gry: Hold, Accent oraz groove z wykresem odchyłek czasowych szablonu, podglądem pętli i playheadem.",
					"annotation_name": "Widok Playstyle",
					"appearance": 0,
					"fontname": "Ableton Sans Small",
					"fontsize": 9.0,
					"id": "view_playstyle",
					"maxclass": "live.text",
					"mode": 1,
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						""
					],
					"parameter_enable": 1,
					"patching_rect": [
						510.0,
						500.0,
						56.0,
						18.0
					],
					"presentation": 1,
					"presentation_rect": [
						140.0,
						14.0,
						72.0,
						18.0
					],
					"rounded": 0.0,
					"saved_attribute_attributes": {
						"valueof": {
							"parameter_longname": "View Playstyle",
							"parameter_shortname": "Playstyle",
							"parameter_type": 2,
							"parameter_mmin": 0.0,
							"parameter_mmax": 1.0,
							"parameter_initial_enable": 1,
							"parameter_initial": [
								0
							],
							"parameter_order": 31,
							"parameter_modmode": 0,
							"parameter_unitstyle": 0.0,
							"parameter_enum": [
								"Off",
								"On"
							],
							"parameter_invisible": 1
						},
						"bgcolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"activebgcolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"bgoncolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"activebgoncolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"bordercolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"focusbordercolor": {
							"expression": "themecolor.live_lcd_bg"
						},
						"textcolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"activetextcolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"textoffcolor": {
							"expression": "themecolor.live_lcd_control_fg_zombie"
						},
						"activetextoncolor": {
							"expression": "themecolor.live_lcd_title"
						}
					},
					"text": "Playstyle",
					"texton": "Playstyle",
					"varname": "view_playstyle",
					"bgcolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"activebgcolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"bgoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"activebgoncolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"bordercolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"focusbordercolor": [
						0.059,
						0.059,
						0.059,
						1.0
					],
					"textcolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"activetextcolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"textoffcolor": [
						0.549,
						0.549,
						0.549,
						1.0
					],
					"activetextoncolor": [
						0.71,
						0.71,
						0.71,
						1.0
					]
				}
			},
			{
				"box": {
					"id": "prep_view_pattern",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						1140.0,
						700.0,
						120.0,
						20.0
					],
					"text": "prepend viewpattern"
				}
			},
			{
				"box": {
					"id": "sel_view_pattern",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						""
					],
					"patching_rect": [
						640.0,
						822.0,
						90.0,
						20.0
					],
					"text": "select 0 1"
				}
			},
			{
				"box": {
					"id": "msg_view_pattern_restore",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 1"
				}
			},
			{
				"box": {
					"id": "msg_view_ladder_off_by_pattern",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 0"
				}
			},
			{
				"box": {
					"id": "msg_view_playstyle_off_by_pattern",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 0"
				}
			},
			{
				"box": {
					"id": "msg_init_view_pattern",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 1"
				}
			},
			{
				"box": {
					"id": "prep_view_ladder",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						980.0,
						700.0,
						120.0,
						20.0
					],
					"text": "prepend viewladder"
				}
			},
			{
				"box": {
					"id": "sel_view_ladder",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						""
					],
					"patching_rect": [
						640.0,
						796.0,
						90.0,
						20.0
					],
					"text": "select 0 1"
				}
			},
			{
				"box": {
					"id": "msg_view_ladder_restore",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 1"
				}
			},
			{
				"box": {
					"id": "msg_view_pattern_off_by_ladder",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 0"
				}
			},
			{
				"box": {
					"id": "msg_view_playstyle_off_by_ladder",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 0"
				}
			},
			{
				"box": {
					"id": "msg_init_view_ladder",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 0"
				}
			},
			{
				"box": {
					"id": "prep_view_playstyle",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						1460.0,
						700.0,
						120.0,
						20.0
					],
					"text": "prepend viewplaystyle"
				}
			},
			{
				"box": {
					"id": "sel_view_playstyle",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 2,
					"outlettype": [
						"",
						""
					],
					"patching_rect": [
						640.0,
						874.0,
						90.0,
						20.0
					],
					"text": "select 0 1"
				}
			},
			{
				"box": {
					"id": "msg_view_playstyle_restore",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 1"
				}
			},
			{
				"box": {
					"id": "msg_view_pattern_off_by_playstyle",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 0"
				}
			},
			{
				"box": {
					"id": "msg_view_ladder_off_by_playstyle",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 0"
				}
			},
			{
				"box": {
					"id": "msg_init_view_playstyle",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "set 0"
				}
			},
			{
				"box": {
					"id": "view_init_delay",
					"maxclass": "newobj",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						1180.0,
						630.0,
						70.0,
						20.0
					],
					"text": "delay 30"
				}
			},
			{
				"box": {
					"id": "msg_vis_show_arp",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "script show param_octaves, script show param_startnotes, script show param_targetnotes, script show param_evolvebars, script show param_driftbars, script show param_driftsteps, script show param_aon, script show param_arate, script show param_aratemode, script show param_ashape, script show param_aoffset, script show param_agate, script show param_aoct, script show param_bon, script show param_brate, script show param_bratemode, script show param_bshape, script show param_boffset, script show param_bgate, script show param_boct, script show param_velocity, script show cap_a_on, script show cap_a_rate, script show cap_a_mode, script show cap_a_shape, script show cap_b_on, script show cap_b_rate, script show cap_b_mode, script show cap_b_shape, script show sep_process_voice_a, script show sep_voice_a_b, script show sep_below_voice_b, script show sep_process_output, script show bar_voice_a, script show bar_voice_b, script hide param_hold, script hide param_accent, script hide param_groove, script hide param_grooveamount, script hide param_groovequantize, script hide param_groovevelocity, script hide param_grooverandom, script hide param_groovebase, script hide cap_groove, script hide cap_groove_base, script hide sep_playstyle_mid"
				}
			},
			{
				"box": {
					"id": "msg_vis_show_playstyle",
					"maxclass": "message",
					"numinlets": 1,
					"numoutlets": 1,
					"outlettype": [
						""
					],
					"patching_rect": [
						820.0,
						816.0,
						80.0,
						20.0
					],
					"text": "script show param_hold, script show param_accent, script show param_groove, script show param_grooveamount, script show param_groovequantize, script show param_groovevelocity, script show param_grooverandom, script show param_groovebase, script show cap_groove, script show cap_groove_base, script show sep_playstyle_mid, script hide param_octaves, script hide param_startnotes, script hide param_targetnotes, script hide param_evolvebars, script hide param_driftbars, script hide param_driftsteps, script hide param_aon, script hide param_arate, script hide param_aratemode, script hide param_ashape, script hide param_aoffset, script hide param_agate, script hide param_aoct, script hide param_bon, script hide param_brate, script hide param_bratemode, script hide param_bshape, script hide param_boffset, script hide param_bgate, script hide param_boct, script hide param_velocity, script hide cap_a_on, script hide cap_a_rate, script hide cap_a_mode, script hide cap_a_shape, script hide cap_b_on, script hide cap_b_rate, script hide cap_b_mode, script hide cap_b_shape, script hide sep_process_voice_a, script hide sep_voice_a_b, script hide sep_below_voice_b, script hide sep_process_output, script hide bar_voice_a, script hide bar_voice_b"
				}
			}
		],
		"lines": [
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"midiin_obj",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"thisdev_obj",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"midiout_obj",
						0
					],
					"source": [
						"engine_js",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"hero_ui",
						0
					],
					"source": [
						"engine_js",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"ui_visibility",
						0
					],
					"source": [
						"engine_js",
						2
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"hero_ui",
						0
					],
					"source": [
						"livecolors_obj",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-2",
						0
					],
					"source": [
						"dial-1",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-2",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-4",
						0
					],
					"source": [
						"dial-3",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-4",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-6",
						0
					],
					"source": [
						"dial-5",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-6",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-8",
						0
					],
					"source": [
						"dial-7",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-8",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-10",
						0
					],
					"source": [
						"dial-9",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-10",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-12",
						0
					],
					"source": [
						"dial-11",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-12",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-14",
						0
					],
					"source": [
						"toggle-13",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-14",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-16",
						0
					],
					"source": [
						"menu-15",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-16",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-18",
						0
					],
					"source": [
						"tab-17",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-18",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-20",
						0
					],
					"source": [
						"menu-19",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-20",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-22",
						0
					],
					"source": [
						"dial-21",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-22",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-24",
						0
					],
					"source": [
						"dial-23",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-24",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-26",
						0
					],
					"source": [
						"dial-25",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-26",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-28",
						0
					],
					"source": [
						"toggle-27",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-28",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-30",
						0
					],
					"source": [
						"menu-29",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-30",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-32",
						0
					],
					"source": [
						"tab-31",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-32",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-34",
						0
					],
					"source": [
						"menu-33",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-34",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-36",
						0
					],
					"source": [
						"dial-35",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-36",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-38",
						0
					],
					"source": [
						"dial-37",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-38",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-40",
						0
					],
					"source": [
						"dial-39",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-40",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-42",
						0
					],
					"source": [
						"dial-41",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-42",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-44",
						0
					],
					"source": [
						"dial-43",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-44",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-45",
						0
					],
					"source": [
						"param_hold",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-45",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-47",
						0
					],
					"source": [
						"menu-46",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-47",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-49",
						0
					],
					"source": [
						"dial-48",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-49",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-51",
						0
					],
					"source": [
						"dial-50",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-51",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-53",
						0
					],
					"source": [
						"dial-52",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-53",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-55",
						0
					],
					"source": [
						"dial-54",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-55",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"obj-57",
						0
					],
					"source": [
						"tab-56",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"obj-57",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"sel_view_pattern",
						0
					],
					"source": [
						"view_pattern",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_view_pattern_restore",
						0
					],
					"source": [
						"sel_view_pattern",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_pattern",
						0
					],
					"source": [
						"msg_view_pattern_restore",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"prep_view_pattern",
						0
					],
					"source": [
						"sel_view_pattern",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"hero_ui",
						0
					],
					"source": [
						"prep_view_pattern",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"prep_view_pattern",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_view_ladder_off_by_pattern",
						0
					],
					"source": [
						"sel_view_pattern",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_ladder",
						0
					],
					"source": [
						"msg_view_ladder_off_by_pattern",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_view_playstyle_off_by_pattern",
						0
					],
					"source": [
						"sel_view_pattern",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_playstyle",
						0
					],
					"source": [
						"msg_view_playstyle_off_by_pattern",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"sel_view_ladder",
						0
					],
					"source": [
						"view_ladder",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_view_ladder_restore",
						0
					],
					"source": [
						"sel_view_ladder",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_ladder",
						0
					],
					"source": [
						"msg_view_ladder_restore",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"prep_view_ladder",
						0
					],
					"source": [
						"sel_view_ladder",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"hero_ui",
						0
					],
					"source": [
						"prep_view_ladder",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"prep_view_ladder",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_view_pattern_off_by_ladder",
						0
					],
					"source": [
						"sel_view_ladder",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_pattern",
						0
					],
					"source": [
						"msg_view_pattern_off_by_ladder",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_view_playstyle_off_by_ladder",
						0
					],
					"source": [
						"sel_view_ladder",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_playstyle",
						0
					],
					"source": [
						"msg_view_playstyle_off_by_ladder",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"sel_view_playstyle",
						0
					],
					"source": [
						"view_playstyle",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_view_playstyle_restore",
						0
					],
					"source": [
						"sel_view_playstyle",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_playstyle",
						0
					],
					"source": [
						"msg_view_playstyle_restore",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"prep_view_playstyle",
						0
					],
					"source": [
						"sel_view_playstyle",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"hero_ui",
						0
					],
					"source": [
						"prep_view_playstyle",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"engine_js",
						0
					],
					"source": [
						"prep_view_playstyle",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_view_pattern_off_by_playstyle",
						0
					],
					"source": [
						"sel_view_playstyle",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_pattern",
						0
					],
					"source": [
						"msg_view_pattern_off_by_playstyle",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_view_ladder_off_by_playstyle",
						0
					],
					"source": [
						"sel_view_playstyle",
						1
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_ladder",
						0
					],
					"source": [
						"msg_view_ladder_off_by_playstyle",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_init_delay",
						0
					],
					"source": [
						"thisdev_obj",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_init_view_pattern",
						0
					],
					"source": [
						"view_init_delay",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_pattern",
						0
					],
					"source": [
						"msg_init_view_pattern",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_init_view_ladder",
						0
					],
					"source": [
						"view_init_delay",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_ladder",
						0
					],
					"source": [
						"msg_init_view_ladder",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_init_view_playstyle",
						0
					],
					"source": [
						"view_init_delay",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"view_playstyle",
						0
					],
					"source": [
						"msg_init_view_playstyle",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_vis_show_arp",
						0
					],
					"source": [
						"prep_view_pattern",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_vis_show_arp",
						0
					],
					"source": [
						"prep_view_ladder",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_vis_show_playstyle",
						0
					],
					"source": [
						"prep_view_playstyle",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"ui_visibility",
						0
					],
					"source": [
						"msg_vis_show_arp",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"ui_visibility",
						0
					],
					"source": [
						"msg_vis_show_playstyle",
						0
					]
				}
			},
			{
				"patchline": {
					"destination": [
						"msg_vis_show_arp",
						0
					],
					"source": [
						"view_init_delay",
						0
					]
				}
			}
		],
		"dependency_cache": [],
		"latency": 0,
		"autosave": 0
	}
}