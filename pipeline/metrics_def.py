# id | name | unit | dir(+1 higher is better) | domain | lever weights | kind (lin/log) | decimals | plain-language note
M="""sp_dyn_le00_fe_in|Women's life expectancy|years|1|health|health:.6,floor:.2,clean:.2|lin|1
sp_dyn_le00_ma_in|Men's life expectancy|years|1|health|health:.6,floor:.2,clean:.2|lin|1
sp_dyn_to65_fe_zs|Women who live to 65|%|1|health|health:1|lin|1
sp_dyn_to65_ma_zs|Men who live to 65|%|1|health|health:1|lin|1
sh_dyn_mort|Children who die before age 5|per 1,000 births|-1|health|health:.7,services:.3|log|1
sh_dyn_nmrt|Newborn deaths|per 1,000 births|-1|health|health:1|log|1
sp_dyn_imrt_in|Infant deaths|per 1,000 births|-1|health|health:.7,services:.3|log|1
sh_sta_mmrt|Mothers who die in childbirth|per 100,000 births|-1|health|health:1|log|0
sh_dyn_ncom_zs|Early deaths from heart disease, cancer, diabetes|% of people 30 to 70|-1|health|health:.6,time:.2,community:.2|log|1
sh_sta_suic_p5|Suicide|per 100,000|-1|health|health:.4,community:.4,floor:.2|log|1
sh_sta_traf_p5|Road deaths|per 100,000|-1|safety|homes:.5,health:.5|log|1
sh_sta_airp_p5|Deaths from dirty air|per 100,000|-1|nature|clean:1|log|1
sh_sta_wash_p5|Deaths from unsafe water|per 100,000|-1|home|services:.5,world:.5|log|1
sh_sta_pois_p5|Accidental poisoning deaths|per 100,000|-1|health|health:1|log|2
sh_uhc_sci|Health care coverage|index 0 to 100|1|health|health:1|lin|0
sh_uhc_fh40|People hurt by medical bills|%|-1|health|health:1|log|1
sh_uhc_fh40_impov|People pushed deeper into poverty by medical bills|%|-1|health|health:1|log|1
sh_xpd_oopc_ch_zs|Health care paid out of pocket|% of health spending|-1|health|health:1|log|1
sh_med_phys_zs|Doctors|per 1,000|1|health|health:1|lin|2
sh_med_numw_p3|Nurses and midwives|per 1,000|1|health|health:1|lin|1
sh_med_beds_zs|Hospital beds|per 1,000|1|health|health:1|lin|1
sh_prv_smok|Adults who smoke|%|-1|health|health:1|log|1
sh_alc_pcap_li|Alcohol drunk per adult|liters a year|-1|health|health:.5,community:.5|log|1
sh_sta_diab_zs|Adults with diabetes|%|-1|health|health:.6,time:.4|log|1
sh_imm_meas|Children vaccinated against measles|%|1|health|health:1|lin|0
sh_imm_idpt|Children vaccinated against diphtheria and tetanus|%|1|health|health:1|lin|0
sh_sta_brtc_zs|Births with a skilled helper|%|1|health|health:1|lin|0
sh_anm_allw_zs|Women with anemia|%|-1|health|health:.5,floor:.5|log|1
sh_tbs_incd|Tuberculosis|per 100,000|-1|health|health:1|log|1
sh_mlr_incd_p3|Malaria|per 1,000 at risk|-1|health|health:.5,world:.5|log|1
sh_hiv_incd_tl_p3|New HIV infections|per 1,000|-1|health|health:1|log|2
sh_sta_stnt_me_zs|Children too short for their age|%|-1|health|floor:.5,services:.5|log|1
sh_sta_owgh_me_zs|Young children who are overweight|%|-1|health|health:.5,services:.5|log|1
sh_sta_brtw_zs|Babies born too small|%|-1|health|health:.5,floor:.5|log|1
sn_itk_defc_zs|People who are undernourished|%|-1|money|floor:.6,world:.4|log|1
sn_itk_msfi_zs|People unsure of their next meal|%|-1|money|floor:1|log|1
sn_itk_svfi_zs|People who go hungry for a day or more|%|-1|money|floor:1|log|1
sh_h2o_smdw_zs|Safe drinking water at home|%|1|home|services:.5,world:.5|lin|0
sh_h2o_basw_zs|Basic drinking water nearby|%|1|home|services:.5,world:.5|lin|0
sh_sta_smss_zs|Safe toilets and sewage|%|1|home|services:.5,world:.5|lin|0
sh_sta_bass_zs|Basic toilet at home|%|1|home|services:.5,world:.5|lin|0
sh_sta_hygn_zs|Soap and water at home|%|1|home|services:.5,world:.5|lin|0
eg_elc_accs_zs|Homes with electricity|%|1|home|clean:.5,world:.5|lin|0
eg_cft_accs_zs|Homes with clean cooking|%|1|home|clean:.5,world:.5|lin|0
en_pop_slum_ur_zs|City people living in slums|%|-1|home|homes:1|log|1
it_net_user_zs|People online|%|1|home|services:.5,share:.5|lin|0
it_net_bbnd_p2|Home broadband lines|per 100 people|1|home|services:.5,share:.5|lin|1
fx_own_totl_zs|Adults with a bank or phone money account|%|1|money|floor:1|lin|0
si_dst_50md|People living on less than half the typical income|%|-1|money|floor:1|log|1
si_pov_sopo|People poor by their own country's standards|%|-1|money|floor:1|log|1
si_dst_frst_20|Income going to the poorest fifth|%|1|money|floor:.7,fund:.3|lin|1
si_dst_10th_10|Income going to the richest tenth|%|-1|money|floor:.5,fund:.3,land:.2|lin|1
si_spr_pgap|Prosperity gap|times below $28 a day|-1|money|floor:.6,share:.4|log|1
sl_uem_totl_zs|Unemployment|%|-1|work|jobs:1|log|1
sl_uem_1524_zs|Youth unemployment|%|-1|work|jobs:.6,services:.4|log|1
sl_uem_neet_zs|Young people not working or studying|%|-1|work|jobs:.5,services:.5|log|1
sl_emp_vuln_zs|Workers in shaky, unprotected jobs|%|-1|work|jobs:.5,floor:.5|log|1
sl_emp_totl_sp_fe_zs|Women with a paid job|%|1|work|services:.6,jobs:.4|lin|0
sl_tlf_cact_fm_zs|Women in paid work for every 100 men|per 100 men|1|work|services:.7,time:.3|lin|0
sl_tlf_0714_zs|Children aged 7 to 14 who work|%|-1|work|floor:.6,services:.4|log|1
se_adt_litr_zs|Adults who can read|%|1|learning|services:1|lin|0
se_adt_1524_lt_zs|Young people who can read|%|1|learning|services:1|lin|0
se_prm_cmpt_zs|Children who finish primary school|%|1|learning|services:1|lin|0
se_sec_cmpt_lo_zs|Teens who finish middle school|%|1|learning|services:1|lin|0
se_sec_enrr|High school enrollment|%|1|learning|services:1|lin|0
se_ter_enrr|College and trade school enrollment|%|1|learning|services:.6,community:.4|lin|0
se_pre_enrr|Preschool enrollment|%|1|learning|services:1|lin|0
se_lpv_prim|Ten-year-olds who cannot read a simple story|%|-1|learning|services:1|log|1
se_prm_uner_zs|Children out of school|%|-1|learning|services:1|log|1
se_ter_cuat_ba_zs|Adults with a degree|%|1|learning|services:.6,community:.4|lin|0
se_xpd_totl_gd_zs|Spending on schools|% of economy|1|learning|services:1|lin|1
hd_hcip_ovrl_to|Skills and health of the next generation|index 0 to 325|1|learning|services:.6,health:.4|lin|0
gb_xpd_rsdv_gd_zs|Research spending|% of economy|1|ideas|science:1|lin|2
sp_pop_scie_rd_p6|Researchers|per million people|1|ideas|science:1|lin|0
x_articles|Science papers|per million people|1|ideas|science:1|lin|0
x_patents|Patents by residents|per million people|1|ideas|science:.8,markets:.2|lin|0
tx_val_tech_mf_zs|High-tech share of exports|%|1|ideas|science:.5,share:.5|lin|1
eg_fec_rnew_zs|Renewable share of all energy|%|1|nature|clean:1|lin|1
eg_elc_fosl_zs|Electricity from fossil fuels|%|-1|nature|clean:1|lin|1
eg_egy_prim_pp_kd|Energy used per dollar made|MJ per $|-1|nature|clean:1|log|2
en_ghg_all_pc_ce_ar5|All greenhouse gases per person|tonnes|-1|nature|clean:1|log|1
en_atm_pm25_mc_m3|Dirt in the air (PM2.5)|micrograms per m³|-1|nature|clean:1|log|1
ag_lnd_frst_zs|Land covered by forest|%|1|nature|clean:1|lin|1
er_lnd_ptld_zs|Land protected for nature|%|1|nature|clean:1|lin|1
er_h2o_fwst_zs|Water stress|% of supply used|-1|nature|clean:1|log|0
vc_ihr_psrc_p5|Murders|per 100,000|-1|safety|community:.4,floor:.3,jobs:.3|log|1
sg_vaw_1549_zs|Women hurt by a partner in the past year|%|-1|safety|community:.5,floor:.5|log|1
sp_reg_brth_zs|Births officially registered|%|1|safety|services:1|lin|0
gov_wgi_pv_est|Peace and political stability|score -2.5 to 2.5|1|safety|community:.5,world:.5|lin|2
gov_wgi_rl_est|Rule of law|score -2.5 to 2.5|1|safety|markets:.6,community:.4|lin|2
gov_wgi_va_est|Voice and accountability|score -2.5 to 2.5|1|freedom|community:1|lin|2
gov_wgi_cc_est|Control of corruption|score -2.5 to 2.5|1|freedom|markets:.6,community:.4|lin|2
gov_wgi_ge_est|Government that works|score -2.5 to 2.5|1|freedom|services:.5,markets:.5|lin|2
gov_wgi_rq_est|Fair and simple rules|score -2.5 to 2.5|1|freedom|markets:1|lin|2
sg_gen_parl_zs|Seats in parliament held by women|%|1|freedom|community:1|lin|0
ft_corruption_perception_index_cpi|Clean government score|index 0 to 100|1|freedom|markets:.6,community:.4|lin|0
sp_uwt_tfrt|Women who want family planning but lack it|%|-1|freedom|health:1|log|1
sp_ado_tfrt|Teen births|per 1,000 girls|-1|freedom|services:.5,health:.5|log|1"""
MET=[]
for l in M.split('\n'):
    p=l.split('|'); MET.append(dict(id=p[0],name=p[1],unit=p[2],dir=int(p[3]),dom=p[4],lev={k.split(':')[0]:float(k.split(':')[1]) for k in p[5].split(',')},kind=p[6],dec=int(p[7])))
